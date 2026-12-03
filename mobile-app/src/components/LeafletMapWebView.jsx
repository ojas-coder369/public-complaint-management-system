import React, { useMemo } from 'react'
import { View, Text, StyleSheet, Platform } from 'react-native'
import { WebView } from 'react-native-webview'
import { COLORS } from '../utils/theme'

/**
 * Interactive OpenStreetMap + Leaflet Map rendered cleanly in Expo Go via WebView.
 * Supports:
 *   mode="feed"   -> Plots priority-coded pins and sends { type: 'selectPin', id } on popup tap
 *   mode="picker" -> Lets citizen tap anywhere on map and sends { type: 'pickLocation', lat, lng }
 */
const LeafletMapWebView = ({
  mode = 'feed',
  pins = [],
  center = [22.7196, 75.8577],
  zoom = 12,
  height = 380,
  onSelectPin,
  onPickLocation,
}) => {
  const htmlContent = useMemo(() => {
    const safePinsJson = JSON.stringify(pins || [])
    const safeCenter = JSON.stringify([center[0] || 22.7196, center[1] || 75.8577])

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; font-family: -apple-system, sans-serif; }
    .popup-btn {
      margin-top: 6px; padding: 6px 10px; background: #0284c7; color: #fff;
      border: none; border-radius: 6px; font-weight: 700; font-size: 12px; width: 100%; cursor: pointer;
    }
    .tag { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; margin-right: 4px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var center = ${safeCenter};
    var mode = "${mode}";
    var pins = ${safePinsJson};
    var map = L.map('map').setView(center, ${zoom});

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: 'OpenStreetMap'
    }).addTo(map);

    function getPinColor(status, priority) {
      if (status === 'resolved' || status === 'closed') return '#10b981';
      if (status === 'in_progress') return '#f59e0b';
      if (priority === 'critical') return '#ef4444';
      return '#0284c7';
    }

    function createPinIcon(color) {
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="' + color + '" width="30" height="30" stroke="#ffffff" stroke-width="1.5"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>';
      return L.divIcon({
        html: svg,
        className: '',
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -28]
      });
    }

    if (mode === 'picker') {
      var marker = L.marker(center, { draggable: true, icon: createPinIcon('#ef4444') }).addTo(map);
      function sendCoords(lat, lng) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pickLocation', lat: lat, lng: lng }));
        }
      }
      map.on('click', function(e) {
        marker.setLatLng(e.latlng);
        sendCoords(e.latlng.lat, e.latlng.lng);
      });
      marker.on('dragend', function(e) {
        var pos = marker.getLatLng();
        sendCoords(pos.lat, pos.lng);
      });
    } else {
      pins.forEach(function(pin) {
        if (!pin.latitude || !pin.longitude) return;
        var color = getPinColor(pin.status, pin.priority);
        var m = L.marker([pin.latitude, pin.longitude], { icon: createPinIcon(color) }).addTo(map);
        var html = '<div style="min-width:170px;">' +
          '<div style="font-size:11px;font-weight:700;color:#0284c7;">' + (pin.complaint_number || '') + '</div>' +
          '<div style="font-weight:700;font-size:13px;margin:3px 0;">' + (pin.title || '') + '</div>' +
          '<div><span class="tag" style="background:#f1f5f9;color:#0f172a;">' + (pin.priority || '').toUpperCase() + '</span>' +
          '<span class="tag" style="background:#e0f2fe;color:#0369a1;">' + (pin.status || '').replace('_', ' ').toUpperCase() + '</span></div>' +
          (pin.landmark ? '<div style="font-size:11px;color:#64748b;margin-top:4px;">📍 ' + pin.landmark + '</div>' : '') +
          '<button class="popup-btn" onclick="openPin(' + pin.id + ')">View Details →</button>' +
          '</div>';
        m.bindPopup(html);
      });
    }

    function openPin(id) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'selectPin', id: id }));
      }
    }
  </script>
</body>
</html>`
  }, [mode, pins, center[0], center[1], zoom])

  const handleMessage = (event) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data)
      if (msg.type === 'selectPin' && onSelectPin) {
        onSelectPin(msg.id)
      } else if (msg.type === 'pickLocation' && onPickLocation) {
        onPickLocation(msg.lat, msg.lng)
      }
    } catch (e) {
      // ignore invalid bridge payloads
    }
  }

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.webFallback, { height }]}>
        <Text style={styles.webFallbackText}>
          GIS Map Center: {Number(center[0]).toFixed(4)}, {Number(center[1]).toFixed(4)} ({pins.length} pins)
        </Text>
      </View>
    )
  }

  return (
    <View style={[styles.container, { height }]}>
      <WebView
        originWhitelist={['*']}
        source={{ html: htmlContent }}
        style={styles.webview}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#e2e8f0',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  webFallback: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  webFallbackText: {
    color: COLORS.primaryDark,
    fontWeight: '600',
    fontSize: 13,
  },
})

export default LeafletMapWebView
