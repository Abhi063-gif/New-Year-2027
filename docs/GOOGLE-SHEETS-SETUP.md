# Connect the wish form to Google Sheets

Every finished wish becomes one row in a Google Sheet you own, and the sender is emailed a link to it. It takes about ten minutes and needs no server.

Use the Google account that should own the list, because anyone who can open the sheet can read the names and email addresses in it.

## 1. Create the spreadsheet

1. Go to [sheets.new](https://sheets.new).
2. Name it, for example **New Year 2027 wishes**.
3. Keep sharing set to **Restricted**.

You don't need to type any headings. The script adds them.

## 2. Add the script

1. In that spreadsheet, choose **Extensions > Apps Script**.
2. Delete the sample code, then paste in everything from `google-apps-script/Code.gs`.
3. Open **Project Settings** (the gear), tick **Show "appsscript.json" manifest file in editor**, go back to the editor, open `appsscript.json` and replace it with `google-apps-script/appsscript.json`. This limits the script to this one spreadsheet and to sending email.
4. Near the top of `Code.gs`, set `SITE_URL` to the public address of the site with no slash at the end, for example `var SITE_URL = 'https://newyear.example.com.au';`. The emailed link points there. While it is empty, wishes are saved but no emails are sent.
5. Save.
6. Choose **setup** in the function list at the top and press **Run**. Approve access when Google asks: it needs to edit this spreadsheet and send the sender their link from your account. It may warn that the app isn't verified, because it is your own private script: choose **Advanced**, then continue to your project.

A **Wishes** tab appears in the spreadsheet with these headings:

| Timestamp | Sender Name | Receiver Name | Sender Email | Personalised Message | Campaign Source | Asked To Be Contacted |
| --- | --- | --- | --- | --- | --- | --- |

When someone keeps the original message, the sheet shows `(default message)`. **Asked To Be Contacted** says `Yes` only when they ticked "I'm thinking of moving in 2027. Email me about it."

## 3. Deploy it

1. Choose **Deploy > New deployment**.
2. Click the gear and pick **Web app**.
3. Set **Execute as** to **Me**.
4. Set **Who has access** to **Anyone**. Do not pick "Anyone with Google account", or visitors will be blocked.
5. Press **Deploy** and copy the **Web app URL**. It ends in `/exec`.
6. Open that URL in a private browser window. You should see `"ok":true`. A Google sign-in page means step 4 needs changing.

## 4. Connect the website

The address goes in one setting, `VITE_SHEETS_ENDPOINT`.

- **Netlify:** it is set in `netlify.toml`. Change it there and push to GitHub.
- **Another host:** add `VITE_SHEETS_ENDPOINT` as an environment variable with the web app URL, then redeploy.
- **Building it yourself:** put it in the `.env` file, then run `npm run build`.

```
VITE_SHEETS_ENDPOINT=https://script.google.com/macros/s/XXXXXXXX/exec
VITE_SITE_URL=https://newyear.example.com.au
```

`VITE_SITE_URL` is the public address of the campaign site. Shared links and the WhatsApp preview picture use it. On Netlify you can leave it out: the site uses its Netlify address by itself.

## 5. Test the real thing

1. Send one test row from your computer:

   ```
   npm run check-sheet -- https://script.google.com/macros/s/XXXXXXXX/exec
   ```

   It adds a row from "Setup Test", then sends the same row again to check that duplicates are ignored.
2. Open the live site, make a wish using your own email address, and look for "We've emailed the link to". Open the link in the email and check that the wish looks right.
3. Confirm both rows are in the sheet, then delete them.

## Changing the script later

Edit the code, then choose **Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy**. This keeps the same URL. Making a *new deployment* creates a different URL that the website doesn't know about.

## If something isn't working

| What you see | What to check |
| --- | --- |
| "Your details weren't saved and no copy was emailed" on every wish | `VITE_SHEETS_ENDPOINT` is empty, or the site wasn't rebuilt after it was added |
| "We couldn't confirm that your details were saved" | **Who has access** is not **Anyone**, or the URL ends in `/dev` instead of `/exec` |
| "We're receiving a lot of wishes" | A limit was reached: 12 wishes an hour from one address, or 60 a minute overall. Change the numbers at the top of `Code.gs` |
| "We couldn't email your copy" | `SITE_URL` in `Code.gs` is empty, you haven't deployed a new version since setting it, or Google's daily email limit was reached (about 100 a day on a free account, more on Google Workspace) |
| Nothing new in the sheet | Open **Executions** in the Apps Script editor to read the error |

## What protects the form

- The browser and the script both check every field, so a bad request can't skip the rules.
- A hidden field and a minimum completion time stop simple bots.
- Each submission has its own ID. Double clicks and retries never add a second row.
- Web addresses are refused, so wishes can't be used to spread links.
- The email can only link to your own site, and one address can receive at most five in six hours.
- Text that looks like a formula is stored as plain text.
- The website holds only the public web app address, never a spreadsheet ID, password or key.

These measures stop everyday spam. A determined person could still post to the address directly, so glance at the sheet now and then while the campaign runs.

## Using the email addresses

The privacy notice tells people you will only email them about property if they tick the box asking you to. Australia's Spam Act requires consent before you send marketing messages, so only contact the rows where **Asked To Be Contacted** is `Yes`, and don't add anyone else to a newsletter.
