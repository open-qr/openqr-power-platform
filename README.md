# OpenQR UK

OpenQR UK is a free, open source QR code generator at [openqr.uk](https://openqr.uk). This connector renders QR code images, saves static codes for links, wifi, contacts and more, creates dynamic codes whose destination you can change after printing, and reads scan analytics for each dynamic code.

## Publisher: OpenQR

## Prerequisites

You need a free OpenQR account and an API key. API access is included on every plan, including Free.

## Supported Operations

### Get account details
Returns the account that owns the API key, with its plan, limits, usage and features. Useful as a connection check.

### Generate a QR code image
Renders any text or URL (up to 2000 characters) as a PNG or SVG image, with optional size, margin, colours or a saved theme. The output is file content you can save to storage, attach to an email or upload.

### Create a static QR code
Builds a QR payload from structured fields for one of these types: url, text, email, phone, sms, whatsapp, wifi, geo, vcard. Static codes encode their content directly: no short link, no scan analytics, and they cannot be edited. Pass the returned **Payload** to **Generate a QR code image** to render it.

### List dynamic QR codes
Lists your dynamic codes, with search on label, slug and destination, and cursor paging.

### Create a dynamic QR code
Creates an editable short link on oqr.to that redirects to your destination. Encode the returned **Short URL** in the QR image you print.

### Create up to 200 dynamic QR codes
Creates many dynamic codes in one request.

### Get a dynamic QR code
Returns one code's destination, short link, label, tags, folder, status and creation date.

### Update a dynamic QR code
Changes any field you send: destination, label, custom slug, tags, folder, theme, app-store destinations for iOS and Android, a scheduled pause, or PIN/password protection. Changing the destination re-points every printed copy.

### Delete a dynamic QR code
Permanently deletes a code. Printed copies stop redirecting.

### Get scan analytics for a dynamic QR code
Returns lifetime and windowed scan totals plus daily and per-country breakdowns. Device and referrer breakdowns are included on plans with detailed analytics.

## Obtaining Credentials

1. Go to [https://openqr.uk/api](https://openqr.uk/api) and sign in with your email address (a sign-in link is emailed to you).
2. Create an API key. Keys start with `oqr_`.
3. When you create a connection, paste the key into **API Key**. Paste the key only: the connector adds the `Bearer` prefix itself.

## Known Issues and Limitations

- The Free plan allows 1 active dynamic code. Creating another returns HTTP 403 with code `plan_limit_exceeded`. Paid plans raise the cap; see [https://openqr.uk/pricing](https://openqr.uk/pricing).
- Changing a dynamic code's destination (including the iOS and Android destinations) needs a paid plan, starting with Starter. On Free the code keeps working as printed, and the update returns HTTP 403 with code `plan_limit_exceeded`. PIN and password protection need Pro or above.
- Every API key is limited to 120 requests per minute. Code creation is also limited to 300 codes per hour per account; a bulk request counts each code and is rejected whole (nothing created) if it exceeds the remaining budget.
- Scan analytics history is clamped to your plan (Free: 7 days, country breakdown only). Countries with fewer than 5 scans in the window are not named.
- Destinations must be public http or https URLs. Private, internal and oqr.to addresses are rejected.
- Fields that the API accepts as `null` to clear a value (label, folder, iOS or Android destination, scheduled pause, protection) cannot be cleared from this connector, because the action form cannot send `null`. Clear them in the dashboard at [https://openqr.uk/dashboard](https://openqr.uk/dashboard).
- Use the **Idempotency Key** parameter on create actions when a flow may retry: a retry with the same key within 24 hours returns the first response instead of creating a second code.
- Errors are JSON with a stable `code` field: `unauthorized`, `invalid_request`, `plan_limit_exceeded`, `rate_limited`, `slug_taken`, `unsafe_destination`, `not_found`.

## Deployment Instructions

Deploy as a custom connector with the [Power Platform Connectors CLI](https://learn.microsoft.com/en-us/connectors/custom-connectors/paconn-cli):

```
paconn create --api-def apiDefinition.swagger.json --api-prop apiProperties.json --icon icon.png
```

Full API reference: [https://openqr.uk/api](https://openqr.uk/api) and the OpenAPI document at [https://openqr.uk/openapi.json](https://openqr.uk/openapi.json).

## About this repository

This is the source of the OpenQR UK custom connector for Microsoft Power Automate, Power Apps and Azure Logic Apps. Until certification completes you can import it as a custom connector yourself:

1. In Power Automate or Power Apps, go to **Custom connectors**, then **New custom connector**, then **Import an OpenAPI file**, and choose `apiDefinition.swagger.json`.
2. On the **Definition** tab, add a **Set HTTP header** policy: header `Authorization`, value `Bearer @connectionParameters('api_key')`, action `override`. The certified build applies this from `apiProperties.json`, so users paste only the key.
3. Create a connection with an API key from [openqr.uk/api](https://openqr.uk/api).

Or with the [Power Platform CLI](https://learn.microsoft.com/power-platform/developer/cli/introduction): `pac connector create --api-definition-file apiDefinition.swagger.json --api-properties-file apiProperties.json --icon-file icon.png`.

`node lint.mjs` checks the definition against Microsoft's certification text rules. API reference: [openqr.uk/api](https://openqr.uk/api). The web app itself is open source at [open-qr/openqr](https://github.com/open-qr/openqr).
