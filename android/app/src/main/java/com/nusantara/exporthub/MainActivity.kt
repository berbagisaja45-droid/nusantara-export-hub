package com.nusantara.exporthub

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { MaterialTheme { EudrFieldApp() } }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun EudrFieldApp() {
    val context = androidx.compose.ui.platform.LocalContext.current
    var role by remember { mutableStateOf("Petani") }
    var farmName by remember { mutableStateOf("") }
    var plotCode by remember { mutableStateOf("") }
    var commodity by remember { mutableStateOf("Kopi") }
    var notes by remember { mutableStateOf("") }
    var gps by remember { mutableStateOf("Belum direkam") }
    var selectedFile by remember { mutableStateOf("Belum ada berkas dipilih") }
    var status by remember { mutableStateOf("Data tersimpan sementara di perangkat. Sinkronisasi server belum diaktifkan.") }

    val documentPicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri?.let {
            try { context.contentResolver.takePersistableUriPermission(it, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (_: Exception) {}
            selectedFile = it.lastPathSegment ?: "Berkas dipilih"
            status = "Berkas dipilih. Unggah akan tersedia setelah koneksi backend dikonfigurasi."
        }
    }
    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        selectedFile = uri?.lastPathSegment ?: "Tidak ada foto dipilih"
        if (uri != null) status = "Foto dipilih. Belum diunggah ke server."
    }
    val locationPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            val manager = context.getSystemService(LocationManager::class.java)
            val provider = if (manager.isProviderEnabled(LocationManager.GPS_PROVIDER)) LocationManager.GPS_PROVIDER else LocationManager.NETWORK_PROVIDER
            try {
                @Suppress("MissingPermission")
                val loc: Location? = manager.getLastKnownLocation(provider)
                gps = if (loc != null) "${loc.latitude}, ${loc.longitude}" else "Lokasi belum tersedia. Aktifkan GPS dan coba lagi."
            } catch (_: Exception) { gps = "Gagal membaca lokasi perangkat." }
        } else gps = "Izin lokasi ditolak."
    }

    Scaffold(
        topBar = { TopAppBar(title = { Text("Nusantara Export Hub") }) }
    ) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("EUDR FIELD COMPANION", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
            Text("Pencatatan kebun & verifikasi lapangan", style = MaterialTheme.typography.headlineSmall)
            Text("Aplikasi pendamping untuk petani dan petugas lapangan. Isi data, rekam koordinat, dan pilih bukti foto/dokumen.")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = role == "Petani", onClick = { role = "Petani" }, label = { Text("Petani") })
                FilterChip(selected = role == "Petugas", onClick = { role = "Petugas" }, label = { Text("Petugas lapangan") })
            }
            ElevatedCard {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(if (role == "Petani") "Registrasi kebun" else "Verifikasi lapangan", style = MaterialTheme.typography.titleMedium)
                    OutlinedTextField(value = farmName, onValueChange = { farmName = it }, label = { Text("Nama kebun / produsen") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = plotCode, onValueChange = { plotCode = it }, label = { Text("Kode petak (plot)") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = commodity, onValueChange = { commodity = it }, label = { Text("Komoditas") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("Catatan lapangan") }, modifier = Modifier.fillMaxWidth(), minLines = 2)
                    Text("Koordinat GPS: $gps", style = MaterialTheme.typography.bodyMedium)
                    Button(onClick = {
                        if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                            val manager = context.getSystemService(LocationManager::class.java)
                            try {
                                @Suppress("MissingPermission")
                                val loc = manager.getLastKnownLocation(LocationManager.GPS_PROVIDER) ?: manager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER)
                                gps = loc?.let { "${it.latitude}, ${it.longitude}" } ?: "Lokasi belum tersedia. Aktifkan GPS."
                            } catch (_: Exception) { gps = "Tidak dapat membaca GPS." }
                        } else locationPermission.launch(Manifest.permission.ACCESS_FINE_LOCATION)
                    }, modifier = Modifier.fillMaxWidth()) { Text("Rekam koordinat GPS") }
                    OutlinedButton(onClick = { imagePicker.launch("image/*") }, modifier = Modifier.fillMaxWidth()) { Text("Pilih foto kebun / bukti") }
                    OutlinedButton(onClick = { documentPicker.launch(arrayOf("application/pdf", "image/*", "application/json", "application/geo+json")) }, modifier = Modifier.fillMaxWidth()) { Text("Pilih dokumen / GeoJSON") }
                    Text(selectedFile, style = MaterialTheme.typography.bodySmall)
                    Button(onClick = {
                        status = if (farmName.isBlank() || plotCode.isBlank()) "Lengkapi nama kebun dan kode petak terlebih dahulu." else "Formulir siap ditinjau. Belum dikirim: integrasi Supabase dan autentikasi belum diaktifkan."
                    }, modifier = Modifier.fillMaxWidth()) { Text(if (role == "Petani") "Simpan draf kebun" else "Simpan catatan verifikasi") }
                }
            }
            ElevatedCard {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Status aplikasi", style = MaterialTheme.typography.titleMedium)
                    Text(status, style = MaterialTheme.typography.bodySmall)
                    Text("Mode prototipe: data belum disinkronkan ke Supabase. Jangan gunakan sebagai bukti kepatuhan resmi.", color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }
            }
            Text("Nusantara Export Hub · EUDR Field Companion · v0.2.0", style = MaterialTheme.typography.labelSmall)
        }
    }
}
