# Apple Wallet Integration for FoundMiles

## Overview

The mobile app now supports adding event passes to Apple Wallet. When a user joins a running event, they can tap "Add to Apple Wallet" to save their event pass for easy access at check-in.

This document describes the backend API endpoint required to generate `.pkpass` files.

---

## Mobile App Implementation

### Component Location
```
src/components/AddToWalletButton.jsx
```

### Where It Appears
- Event detail screen (`src/app/event/[id].jsx`)
- Only visible on iOS devices
- Only shown when user has joined the event

### Current Pass URL Format
```javascript
https://foundmiles.com/api/passes/event/{eventId}
```

---

## Backend Requirements

### API Endpoint

Create an endpoint that generates and returns a signed `.pkpass` file:

```
GET /api/passes/event/:eventId
```

**Headers:**
```
Content-Type: application/vnd.apple.pkpass
Content-Disposition: attachment; filename="event-{eventId}.pkpass"
```

**Response:** Binary `.pkpass` file

---

## Pass Structure

A `.pkpass` file is a ZIP archive containing:

```
event-pass.pkpass/
├── pass.json          # Pass metadata and content
├── manifest.json      # SHA1 hashes of all files
├── signature           # PKCS7 signature
├── icon.png           # 29x29 icon
├── icon@2x.png        # 58x58 icon
├── icon@3x.png        # 87x87 icon
├── logo.png           # 160x50 logo (optional)
├── logo@2x.png        # 320x100 logo
├── strip.png          # 312x123 strip image (optional)
└── strip@2x.png       # 624x246 strip image
```

---

## pass.json Structure

```json
{
  "formatVersion": 1,
  "passTypeIdentifier": "pass.com.foundmiles.event",
  "serialNumber": "event-{eventId}-{oderId}",
  "teamIdentifier": "YOUR_APPLE_TEAM_ID",
  "organizationName": "FoundMiles",
  "description": "Running Event Pass",
  "logoText": "FoundMiles",
  "foregroundColor": "rgb(255, 255, 255)",
  "backgroundColor": "rgb(0, 0, 0)",
  "labelColor": "rgb(155, 155, 155)",

  "eventTicket": {
    "primaryFields": [
      {
        "key": "event",
        "label": "EVENT",
        "value": "Morning 5K Run"
      }
    ],
    "secondaryFields": [
      {
        "key": "date",
        "label": "DATE",
        "value": "Jan 15, 2026",
        "dateStyle": "PKDateStyleMedium"
      },
      {
        "key": "time",
        "label": "TIME",
        "value": "7:00 AM"
      }
    ],
    "auxiliaryFields": [
      {
        "key": "location",
        "label": "LOCATION",
        "value": "Central Park, NYC"
      },
      {
        "key": "distance",
        "label": "DISTANCE",
        "value": "5 km"
      }
    ],
    "backFields": [
      {
        "key": "organizer",
        "label": "ORGANIZED BY",
        "value": "John Smith"
      },
      {
        "key": "instructions",
        "label": "CHECK-IN",
        "value": "Show this pass at the registration desk 30 minutes before the event starts."
      },
      {
        "key": "contact",
        "label": "CONTACT",
        "value": "support@foundmiles.com"
      }
    ]
  },

  "barcode": {
    "format": "PKBarcodeFormatQR",
    "message": "FOUNDMILES-EVENT-{eventId}-USER-{oderId}",
    "messageEncoding": "iso-8859-1"
  },

  "locations": [
    {
      "latitude": 40.785091,
      "longitude": -73.968285,
      "relevantText": "You're near the event location!"
    }
  ],

  "relevantDate": "2026-01-15T07:00:00-05:00",

  "expirationDate": "2026-01-15T12:00:00-05:00"
}
```

---

## Apple Developer Setup

### 1. Create Pass Type ID

1. Go to [Apple Developer Portal](https://developer.apple.com/account/resources/identifiers/list/passTypeId)
2. Click "+" to create a new identifier
3. Select "Pass Type IDs"
4. Enter description: `FoundMiles Event Pass`
5. Enter identifier: `pass.com.foundmiles.event`

### 2. Create Pass Signing Certificate

1. Go to [Certificates](https://developer.apple.com/account/resources/certificates/list)
2. Click "+" to create new certificate
3. Select "Pass Type ID Certificate"
4. Select your Pass Type ID
5. Follow CSR instructions
6. Download and install the certificate

### 3. Export Certificate for Server

```bash
# Export from Keychain as .p12 file, then convert:
openssl pkcs12 -in certificate.p12 -out pass-cert.pem -nodes
```

---

## Node.js Implementation Example

### Install Dependencies

```bash
npm install passkit-generator
```

### Generate Pass

```javascript
import { PKPass } from "passkit-generator";
import path from "path";

export async function generateEventPass(event, user) {
  const pass = new PKPass(
    {
      // Pass model directory with template files
      model: path.resolve("./pass-templates/event"),
      certificates: {
        wwdr: path.resolve("./certs/wwdr.pem"),        // Apple WWDR certificate
        signerCert: path.resolve("./certs/pass-cert.pem"),
        signerKey: path.resolve("./certs/pass-key.pem"),
        signerKeyPassphrase: process.env.PASS_KEY_PASSWORD,
      },
    },
    {
      serialNumber: `event-${event.id}-user-${user.id}`,
      description: "Running Event Pass",
      organizationName: "FoundMiles",
      logoText: "FoundMiles",
    }
  );

  // Set pass fields
  pass.primaryFields.push({
    key: "event",
    label: "EVENT",
    value: event.title,
  });

  pass.secondaryFields.push(
    {
      key: "date",
      label: "DATE",
      value: formatDate(event.start_time),
    },
    {
      key: "time",
      label: "TIME",
      value: formatTime(event.start_time),
    }
  );

  pass.auxiliaryFields.push(
    {
      key: "location",
      label: "LOCATION",
      value: event.location_name,
    },
    {
      key: "distance",
      label: "DISTANCE",
      value: `${event.distance_km} km`,
    }
  );

  // Add QR code for check-in
  pass.setBarcodes({
    format: "PKBarcodeFormatQR",
    message: `FOUNDMILES-${event.id}-${user.id}`,
    messageEncoding: "iso-8859-1",
  });

  // Add location-based notification
  if (event.location_lat && event.location_lng) {
    pass.setLocations([
      {
        latitude: event.location_lat,
        longitude: event.location_lng,
        relevantText: "You're near the starting point!",
      },
    ]);
  }

  // Set relevant date for lock screen
  pass.setRelevantDate(new Date(event.start_time));

  // Generate the .pkpass buffer
  const buffer = pass.getAsBuffer();

  return buffer;
}
```

### API Route (Next.js Example)

```javascript
// app/api/passes/event/[id]/route.js

import { generateEventPass } from "@/lib/passkit";
import { createClient } from "@/lib/supabase/server";

export async function GET(request, { params }) {
  const { id } = params;
  const supabase = createClient();

  // Get current user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Verify user has joined the event
  const { data: participant } = await supabase
    .from("event_participants")
    .select("*")
    .eq("event_id", id)
    .eq("user_id", user.id)
    .single();

  if (!participant) {
    return new Response("Not registered for this event", { status: 403 });
  }

  // Get event details
  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .single();

  if (!event) {
    return new Response("Event not found", { status: 404 });
  }

  // Generate pass
  const passBuffer = await generateEventPass(event, user);

  return new Response(passBuffer, {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": `attachment; filename="foundmiles-${id}.pkpass"`,
    },
  });
}
```

---

## Mobile App Update

Once the backend is ready, update the `buildPassUrl` function in `AddToWalletButton.jsx`:

```javascript
const buildPassUrl = (eventData) => {
  return `https://api.foundmiles.com/api/passes/event/${eventData.id}`;
};
```

---

## Testing

### Simulator Limitations
- Apple Wallet is not available in iOS Simulator
- Test on a real device

### Test Pass
Apple provides a sample pass for testing:
```
https://developer.apple.com/services-account/download?path=/iOS/Wallet_Support_Materials/WalletCompanionFiles.zip
```

### Debug Tips
1. Check pass validity: Rename `.pkpass` to `.zip` and extract
2. Verify `manifest.json` has correct SHA1 hashes
3. Ensure all referenced images exist
4. Check certificate expiration

---

## Pass Design Guidelines

| Element | Size | Purpose |
|---------|------|---------|
| icon.png | 29x29 | Notification icon |
| icon@2x.png | 58x58 | Notification icon (retina) |
| icon@3x.png | 87x87 | Notification icon (3x) |
| logo.png | 160x50 | Top-left logo |
| logo@2x.png | 320x100 | Top-left logo (retina) |
| strip.png | 312x123 | Background strip |
| strip@2x.png | 624x246 | Background strip (retina) |
| thumbnail.png | 90x90 | Event ticket thumbnail |
| thumbnail@2x.png | 180x180 | Thumbnail (retina) |

---

## Resources

- [Apple Wallet Developer Guide](https://developer.apple.com/documentation/walletpasses)
- [PassKit Package Format Reference](https://developer.apple.com/library/archive/documentation/UserExperience/Reference/PassKit_Bundle/Chapters/Introduction.html)
- [passkit-generator npm package](https://www.npmjs.com/package/passkit-generator)
- [Apple WWDR Certificate](https://www.apple.com/certificateauthority/)

---

## Checklist

- [ ] Create Pass Type ID in Apple Developer Portal
- [ ] Generate and export signing certificate
- [ ] Download Apple WWDR certificate
- [ ] Set up pass template directory with images
- [ ] Implement `/api/passes/event/:id` endpoint
- [ ] Update mobile app `buildPassUrl` function
- [ ] Test on real iOS device
