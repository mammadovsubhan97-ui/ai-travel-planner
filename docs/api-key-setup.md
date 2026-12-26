# API key and cost protection

These settings live in the Google Cloud, Vercel, and OpenAI dashboards. The code cannot apply them for you.

## 1. Restrict the Google Maps key

The key is visible in the browser, as the Maps JavaScript API requires. Restrictions stop other websites from using it.

Open [Google Cloud Console > Google Maps Platform > Credentials](https://console.cloud.google.com/google/maps-apis/credentials) and select the key.

**Application restrictions:** choose **Websites** and add each address that serves the app, without a path:

```text
https://your-app.vercel.app
```

Add any other domain you use. Preview deployments have different addresses, so maps and weather will not work there unless you add them.

**API restrictions:** choose **Restrict key** and select only:

- Maps JavaScript API
- Geocoding API

Select **Save**. Changes can take a few minutes to apply.

**Local development:** create a second key for `http://localhost:3000` with the same two APIs, and use it in `.env.local`. This keeps `localhost` off the public key.

**Quotas:** lower the daily quotas for both APIs to a level that suits your traffic. A budget alert only notifies you and does not stop usage.

### Check the result

1. Open the live site and generate a trip. The weather panel and **Show on Map** should both work.
2. If they fail, open the browser console. `RefererNotAllowedMapError` means the address is missing from the website list. `ApiNotActivatedMapError` means an API is not enabled in the project.

## 2. Add a Vercel Firewall rate limit

The app limits requests in memory, so each server instance keeps its own count. A firewall rule adds a limit in front of all instances. Vercel counts it separately in each region.

In the Vercel project, open **Firewall > Configure > + New Rule**:

| Setting | Value |
|---------|-------|
| If | Request Path equals `/api/generate` |
| Then | Rate Limit |
| Strategy | Fixed Window |
| Time window | 60 seconds |
| Request limit | 5 |
| Key | IP |
| Action | Too Many Requests (429) |

Select **Save Rule**, then **Review Changes** and **Publish**. Hobby projects can have one rate limit rule each. If several Vercel projects serve this app, add the rule to every one of them. This app's rule, 5 requests per 60 seconds per IP, is configured on all three of its Vercel projects.

## 3. Limit OpenAI spending

In the [OpenAI dashboard](https://platform.openai.com/settings):

- Keep this app's key in its own project, so that its usage is easy to see and the key is easy to revoke.
- Review the limits and usage alerts for that project.
- If you use prepaid credit, turn off automatic recharge so that spending stops when the credit runs out.

## If a key is exposed

Create a new key, update it in Vercel and `.env.local`, redeploy, and then delete the old key. Removing a key from the code or Git history does not make it safe again.
