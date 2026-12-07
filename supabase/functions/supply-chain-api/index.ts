const corsHeaders = {
  "Access-Control-Allow-Origin": "https://berbagisaja45-droid.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

const clean = (value: unknown, max = 500) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const allowedStages = [
  "sourcing", "collection", "processing", "quality_check", "warehouse",
  "export_documents", "customs", "in_transit", "arrived", "delivered", "exception"
];

const validDate = (value: string) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value);

async function requireAdmin(req: Request) {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const expectedEmail = clean(Deno.env.get("ADMIN_EMAIL"), 180).toLowerCase();
  const publishableKey = req.headers.get("apikey") ||
    Deno.env.get("SUPABASE_ANON_KEY") ||
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");

  if (!url || !serviceKey || !expectedEmail || !publishableKey || !token) {
    return { ok: false as const, status: 500, error: "Supply Chain API is not configured." };
  }

  const response = await fetch(url + "/auth/v1/user", {
    headers: { apikey: publishableKey, Authorization: "Bearer " + token }
  });
  if (!response.ok) {
    return { ok: false as const, status: 401, error: "Please sign in again." };
  }
  const user = await response.json();
  if (String(user.email || "").toLowerCase() !== expectedEmail) {
    return { ok: false as const, status: 403, error: "Admin access required." };
  }
  return { ok: true as const, url, serviceKey, headers: {
    apikey: serviceKey,
    Authorization: "Bearer " + serviceKey,
    "Content-Type": "application/json"
  }};
}

async function getPublicShipment(url: string, key: string, trackingCode: string) {
  if (!/^NEH-[A-F0-9]{32}$/.test(trackingCode)) {
    return reply(404, { error: "Tracking code not found." });
  }
  const headers = { apikey: key, Authorization: "Bearer " + key };
  const query = new URLSearchParams({
    select: "tracking_code,product_name,producer_name,origin_regency_city,destination_country,quantity,unit,batch_code,current_stage,shipment_status,estimated_departure,estimated_arrival,public_note,created_at,updated_at",
    tracking_code: "eq." + trackingCode,
    limit: "1"
  });
  const lookup = await fetch(url + "/rest/v1/supply_chain_shipments?" + query, { headers });
  if (!lookup.ok) {
    console.error("Public shipment lookup failed:", await lookup.text());
    return reply(500, { error: "Tracking is temporarily unavailable." });
  }
  const shipments = await lookup.json();
  if (!Array.isArray(shipments) || !shipments.length) {
    return reply(404, { error: "Tracking code not found." });
  }
  const shipment = shipments[0];

  const eventQuery = new URLSearchParams({
    select: "stage,event_title,event_description,location_name,occurred_at",
    shipment_id: "eq." + shipment.id,
    is_public: "eq.true",
    order: "occurred_at.asc"
  });
  const eventsResponse = await fetch(
    url + "/rest/v1/supply_chain_events?" + eventQuery,
    { headers }
  );
  if (!eventsResponse.ok) {
    console.error("Public shipment events failed:", await eventsResponse.text());
    return reply(500, { error: "Tracking timeline is temporarily unavailable." });
  }
  return reply(200, { ok: true, shipment, events: await eventsResponse.json() });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.headers.get("origin") !== "https://berbagisaja45-droid.github.io") {
    return reply(403, { error: "Origin not allowed." });
  }
  if (!["GET", "POST"].includes(req.method)) return reply(405, { error: "Method not allowed." });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return reply(500, { error: "Server configuration incomplete." });

  const requestUrl = new URL(req.url);

  if (req.method === "GET" && requestUrl.searchParams.has("tracking_code")) {
    return await getPublicShipment(
      url, serviceKey, clean(requestUrl.searchParams.get("tracking_code"), 80).toUpperCase()
    );
  }

  const auth = await requireAdmin(req);
  if (!auth.ok) return reply(auth.status, { error: auth.error });

  if (req.method === "GET") {
    const shipmentsResponse = await fetch(
      auth.url + "/rest/v1/supply_chain_shipments?select=id,tracking_code,product_name,producer_name,origin_regency_city,destination_country,quantity,unit,batch_code,current_stage,shipment_status,estimated_departure,estimated_arrival,created_at,updated_at&order=created_at.desc&limit=250",
      { headers: auth.headers }
    );
    if (!shipmentsResponse.ok) {
      console.error("Admin shipments load failed:", await shipmentsResponse.text());
      return reply(500, { error: "Could not load shipments." });
    }
    return reply(200, { shipments: await shipmentsResponse.json() });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch { return reply(400, { error: "Invalid JSON." }); }

  if (body.action === "create_shipment") {
    const productName = clean(body.product_name, 180);
    const destination = clean(body.destination_country, 100);
    const quantity = Number(body.quantity);
    const unit = clean(body.unit, 24) || "kg";
    const productId = clean(body.product_id, 60);
    const producerId = clean(body.producer_id, 60);
    const rfqId = clean(body.rfq_id, 60);
    const departure = clean(body.estimated_departure, 10);
    const arrival = clean(body.estimated_arrival, 10);

    if (!productName || !destination || !Number.isFinite(quantity) || quantity <= 0 ||
        !validDate(departure) || !validDate(arrival) ||
        (departure && arrival && arrival < departure)) {
      return reply(400, { error: "Complete product, destination, valid quantity, and valid shipment dates." });
    }

    const row = {
      product_name: productName,
      producer_name: clean(body.producer_name, 180) || null,
      origin_regency_city: clean(body.origin_regency_city, 100) || null,
      destination_country: destination,
      quantity,
      unit,
      batch_code: clean(body.batch_code, 100) || null,
      estimated_departure: departure || null,
      estimated_arrival: arrival || null,
      public_note: clean(body.public_note, 500) || null,
      producer_id: /^[0-9a-f-]{36}$/i.test(producerId) ? producerId : null,
      product_id: /^[0-9a-f-]{36}$/i.test(productId) ? productId : null,
      rfq_id: /^[0-9a-f-]{36}$/i.test(rfqId) ? rfqId : null,
      created_by: clean((await fetch(auth.url + "/auth/v1/user", {
        headers: { apikey: req.headers.get("apikey") || "", Authorization: req.headers.get("authorization") || "" }
      }).then(r => r.json()).catch(() => ({}))).id, 60) || null
    };

    const created = await fetch(auth.url + "/rest/v1/supply_chain_shipments", {
      method: "POST",
      headers: { ...auth.headers, Prefer: "return=representation" },
      body: JSON.stringify(row)
    });
    if (!created.ok) {
      console.error("Create shipment failed:", await created.text());
      return reply(500, { error: "Shipment could not be saved." });
    }
    const createdRows = await created.json();
    const shipment = Array.isArray(createdRows) ? createdRows[0] : null;
    if (!shipment?.id || !shipment?.tracking_code) return reply(500, { error: "Shipment saved but tracking code could not be returned." });

    const eventResponse = await fetch(auth.url + "/rest/v1/supply_chain_events", {
      method: "POST",
      headers: { ...auth.headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        shipment_id: shipment.id,
        stage: "sourcing",
        event_title: "Shipment record created",
        event_description: "The shipment record has been created in Nusantara Export Hub.",
        location_name: row.origin_regency_city,
        is_public: true
      })
    });
    if (!eventResponse.ok) {
      console.error("Initial shipment event failed:", await eventResponse.text());
      return reply(500, { error: "Shipment saved, but its first timeline event failed. Contact the administrator before retrying." });
    }

    return reply(200, {
      ok: true,
      shipment,
      tracking_url: "https://berbagisaja45-droid.github.io/nusantara-export-hub/supply-chain.html?code=" + encodeURIComponent(shipment.tracking_code)
    });
  }

  if (body.action === "add_event") {
    const shipmentId = clean(body.shipment_id, 60);
    const stage = clean(body.stage, 40);
    const title = clean(body.event_title, 140);
    const occurredAt = clean(body.occurred_at, 40);
    if (!/^[0-9a-f-]{36}$/i.test(shipmentId) || !allowedStages.includes(stage) || !title) {
      return reply(400, { error: "Select a shipment, a valid milestone, and an event title." });
    }
    const row = {
      shipment_id: shipmentId,
      stage,
      event_title: title,
      event_description: clean(body.event_description, 800) || null,
      location_name: clean(body.location_name, 160) || null,
      occurred_at: occurredAt && !Number.isNaN(Date.parse(occurredAt)) ? occurredAt : new Date().toISOString(),
      is_public: body.is_public !== false
    };
    const inserted = await fetch(auth.url + "/rest/v1/supply_chain_events", {
      method: "POST",
      headers: { ...auth.headers, Prefer: "return=representation" },
      body: JSON.stringify(row)
    });
    if (!inserted.ok) {
      console.error("Add shipment event failed:", await inserted.text());
      return reply(500, { error: "The shipment milestone could not be saved." });
    }
    return reply(200, { ok: true, event: (await inserted.json())[0] });
  }

  return reply(400, { error: "Unknown supply-chain action." });
});
