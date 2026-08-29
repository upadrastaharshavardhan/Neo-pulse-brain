import { useEffect, useState } from "react";
import { getDevices } from "../lib/api";

export default function Device() {
  const [devices, setDevices] = useState<any[]>([]);

  useEffect(() => {
    getDevices().then(setDevices);
    const t = setInterval(() => getDevices().then(setDevices), 10000);
    return () => clearInterval(t);
  }, []);

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>Devices</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        ESP32-S3 wearables that have registered with this backend.
      </p>

      {devices.length === 0 ? (
        <p style={{ color: "var(--muted)" }}>
          No devices yet. Flash the firmware and make sure BACKEND_HOST points to this machine.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {devices.map((d) => (
            <div
              key={d.id}
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                padding: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{d.id}</div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>FW {d.fw}</div>
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                Last seen {new Date(d.last_seen).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        style={{
          marginTop: 40,
          padding: 20,
          background: "var(--surface)",
          borderRadius: 12,
          border: "1px solid var(--border)",
          fontSize: 13,
          lineHeight: 1.6,
        }}
      >
        <strong>Hardware checklist (MVP-1)</strong>
        <ul style={{ margin: "8px 0 0 18px" }}>
          <li>ESP32-S3-DevKitC-1</li>
          <li>I2S MEMS mic (INMP441 / SPH0645 / ICS-43434)</li>
          <li>Physical privacy switch on GPIO 4</li>
          <li>Status LED on GPIO 2, Recording LED on GPIO 15</li>
          <li>Optional: LiPo + TP4056 / BQ2407x + fuel gauge</li>
        </ul>
        <p style={{ marginTop: 12, color: "var(--muted)" }}>
          Edit <code>firmware/include/config.h</code> → set WiFi SSID/password and BACKEND_HOST,
          then <code>pio run -t upload</code>.
        </p>
      </div>
    </div>
  );
}