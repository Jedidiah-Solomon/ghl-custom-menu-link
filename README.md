# 🌟 GoHighLevel (GHL) Custom Menu Link App by Jedidiah Solomon

## 🔍 What is this?

This is a simple web tool that helps you add, update, and manage custom menu links inside your GoHighLevel (GHL) dashboard without writing any code.

Whether you're an agency owner or just managing a few sub-accounts, this app lets you create quick-access links for your users right from inside GHL.

**See a sample here and use this FREE of Charge to add links to your clients (Especially for non-developers)**: [https://app7.jedidiahsolomon.name.ng](https://app7.jedidiahsolomon.name.ng)

## ✨ What Can You Do With It?

➕ Add custom menu links to your GHL dashboard

✏️ Edit or update existing menu items

🗑️ Delete menus you no longer need

🎨 Customize icons and how links open (new tab, iframe, current tab)

👥 Control which user roles or sub-accounts can see each link

🔒 Toggle access to camera and microphone if needed (iframe mode only)

## 💼 Who is it for?

This tool is made for:

GHL Agency Owners

SaaS Admins

Marketing Teams using GHL

Freelancers

Anyone who wants to make their GHL dashboard more useful

## 🚀 How Does It Work?

Log in to your GHL account

Connect this tool

Use the simple interface to manage your menu links

Instantly see the changes in your GHL dashboard

## 📖 Need More Details?

Click the "View API Documentation" button in the app for full details on how each feature works behind the scenes.

## 🔐 Do I Need a Token or API Key?

Yes, you'll log in via your agency account, and the app handles token generation for you. You just focus on setting up your menus.

## 🔌 API Reference

This app talks to the HighLevel API **v3** (`Version: v3` header) using an agency-level OAuth token with the `custom-menu-link.readonly` and `custom-menu-link.write` scopes.

Every request to this app's own endpoints needs the `companyId` of the connected agency, because the stored token is looked up with it.

| Method   | Endpoint                                 | Purpose            |
| -------- | ---------------------------------------- | ------------------ |
| `POST`   | `/custom-menus`                          | Create a menu link |
| `GET`    | `/custom-menus?companyId=`               | List menu links    |
| `GET`    | `/custom-menus/:customMenuId?companyId=` | Get one menu link  |
| `PUT`    | `/custom-menus/:customMenuId`            | Update a menu link |
| `DELETE` | `/custom-menus/:customMenuId`            | Delete a menu link |

### Create

Required fields: `companyId`, `title`, `url`, `icon`.

| Field                | Values                                                                | Default  |
| -------------------- | --------------------------------------------------------------------- | -------- |
| `icon`               | `{ "name": "yin-yang", "fontFamily": "fas" }` (`fab`, `fas` or `far`) | none     |
| `openMode`           | `iframe`, `new_tab`, `current_tab`                                    | `iframe` |
| `userRole`           | `all`, `admin`, `user`                                                | `all`    |
| `showOnCompany`      | `true` or `false`                                                     | `false`  |
| `showOnLocation`     | `true` or `false`                                                     | `true`   |
| `showToAllLocations` | `true` or `false`                                                     | `false`  |
| `locations`          | array of sub-account IDs                                              | `[]`     |
| `allowCamera`        | `true` or `false` (iframe mode only)                                  | `false`  |
| `allowMicrophone`    | `true` or `false` (iframe mode only)                                  | `false`  |

At least one location ID is required when `showOnLocation` is `true` and `showToAllLocations` is `false`.

```json
{
  "companyId": "your-company-id",
  "title": "My Custom Link",
  "url": "https://example.com",
  "icon": { "name": "example-icon", "fontFamily": "fas" },
  "openMode": "iframe",
  "userRole": "admin",
  "showOnCompany": false,
  "showOnLocation": true,
  "showToAllLocations": false,
  "allowCamera": false,
  "allowMicrophone": false,
  "locations": ["location1", "location2"]
}
```

### List

Query parameters: `companyId` (required), `locationId`, `skip`, `limit` (default 20), `query`, `showOnCompany`.

Returns `{ "customMenus": [], "totalLinks": 0 }`.

### Get one

Pass `?companyId=` to use the stored company token, or send an `Authorization: Bearer <token>` header instead. Returns `{ "customMenu": {} }`.

### Update

Send `companyId` plus any fields you want to change. All other fields are optional. Returns `{ "success": true, "customMenu": {} }`.

### Delete

Send `companyId` in the request body. Returns `{ "success": true, "message": "...", "deletedMenuId": "...", "deletedAt": "..." }`.

## 👨‍💻 Created by

Jedidiah Solomon |
Software & GHL Marketplace Developer

🔗 LinkedIn: [https://www.linkedin.com/in/jedidiahonwubiko/](https://www.linkedin.com/in/jedidiahonwubiko/)

## To use this codebase in your server

1. Clone the repo `https://github.com/Jedidiah-Solomon/ghl-custom-menu-link.git`
2. Create a Firebase account and start Firestore, then get the service account and fill up the `.env` file. Check the `.env.sample` for the required variables.
3. Create a HighLevel marketplace app with the scopes listed above, then add its client ID, client secret and redirect URL to the `.env` file.
4. Add the code to your server and run `npm start`.
5. Done

Note: Feel free to modify the environmental variables to suit your style or taste. Also, `/services/alpha-job.js` holds a cron job scheduled in China time that deletes stored tokens 30 days after an agency connected the app.

## ⚠️ Known Limitations

Access tokens issued by HighLevel expire after a short time and this app does not refresh them yet, so an agency may need to reconnect to get a fresh token.

### To support my work, kindly go to https://www.jedidiahsolomon.name.ng

© <span>2026</span> Jedidiah Solomon
