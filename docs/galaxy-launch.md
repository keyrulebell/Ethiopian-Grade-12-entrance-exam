# Getting the app live on Galaxy Store

The account gates come in a fixed order, and they are not the same gates Google Play has.
What is already built is listed at the end; what is left needs a person, documents and
time.

Samsung's own words are in the sources at the bottom. Where Samsung does not publish a
number — an app review time, for instance — this page says so rather than guessing.

## Where the account stands

The Samsung account and Seller Portal registration exist and are active, set to Ethiopia
as the country/region with **Private Seller** and **Free Distribution Seller** status.
No apps are registered yet. The account does **not** have corporate commercial
distribution status, so an Android binary cannot be uploaded yet: the Add New App flow
stops at the app-type step.

## Which gates apply

Galaxy Store does not have Google Play's personal-account testing requirement. There is no
12-tester closed test and no 14-day wait, and there is no production-access form. The gates
are commercial ones instead:

| Gate | What it is | Blocking? |
| --- | --- | --- |
| A Samsung account | The login for everything else | Yes |
| Seller Portal registration | The seller account the apps live in | Yes |
| Commercial seller status | Required to distribute free or paid apps | Yes |
| App registration | The listing itself, plus the binary | Yes |
| Review | Samsung's own review of the app | Yes |

## The gates, in order

### 1. The Samsung account

Seller Portal access depends on a Samsung account, so the account comes first.

- Create it at <https://account.samsung.com/>, then register with Seller Portal from
  <https://seller.samsungapps.com/> by clicking **Sign Up Now**.
- **The country or region in the Samsung account profile decides the country or region in
  the Seller Portal profile, and it cannot be changed in Seller Portal afterwards.** To
  change it you have to delete the Seller Portal account, fix the Samsung account, and
  register again.
- **The password and email address of the Seller Portal account can only be changed in
  the Samsung account.**
- Samsung recommends a private or company-domain email for commercial seller status
  applications; a public email domain may need an explanation.

### 2. Register with Seller Portal

Two things are decided here that cannot be changed later:

- **Type of member.** A **Private Seller** is a manager account on someone else's Seller
  Portal account, or an account that does not distribute apps. A **Corporate Seller**
  sells under a company name. A Private Seller can still apply for commercial seller
  status later.
- **The name entered in Seller Portal must match the name in the financial information
  used for the commercial seller status application, and must match the government ID
  exactly.** The country in the Seller Portal profile must also match the country of the
  financial institution.

### 3. Apply for commercial seller status

**Distributing a free app needs commercial seller status too.** Samsung's guidance is
that the Seller Portal account from which free or paid apps are distributed must have
commercial seller status. A free app is not an exception.

**There are two kinds of commercial status, and only one of them allows an Android app.**
Seller Portal states it plainly when the Add New App flow is entered:

> To sell Android content, a status change to corporate Commercial Distribution Seller is
> necessary. If you are not a corporate Commercial Distribution Seller, existing Android
> content will be discontinued and you will not be able to register Android content.

| Route | What it allows |
| --- | --- |
| **Request Private Commercial Seller** | Watch apps only |
| **Corporate Commercial Distribution Seller Request** | Android apps — this is the one that has to be filed |

An account that is a Private Seller and has not made this request **cannot upload an
Android binary at all**. The Add New App dialog stops after the app type and default
language with that notice. The status change comes first, and it is reviewed before the
app can be registered.

The application asks for business registration details and, usually, a **D-U-N-S® number**
(a unique 9-digit business identifier issued by Dun & Bradstreet); without one, a copy of
the business registration certificate in English has to be uploaded instead. It also asks
for a payment account able to process USD transactions, with bank name, branch address,
account holder name matching the company name, and SWIFT code. The name and country
submitted here must match the Seller Portal registration exactly. Samsung states that a
request takes **about 4 business days** to review, and the result is notified by mail.

The business registration documents, the D-U-N-S request and the financial details are
private paperwork and are kept outside this repository. They are not published here.

### 4. Where the app is distributed

Galaxy Store sells in named countries and in country groups. **Ethiopia is not a country
in the list; it is reached through the Pan-Africa (English) group**, alongside Angola,
Botswana, Cape Verde, Gambia, Guinea-Bissau, Lesotho, Liberia, Madagascar, Malawi,
Mozambique, Namibia, Sierra Leone, Somalia, Swaziland, Uganda and Zambia.

| Group | Name | Rule |
| --- | --- | --- |
| GLB | Global A | Paid and free |
| GLF | Global A Free | Free applications only |
| GPF | Pan-Africa (English) | Free applications only |
| GPA | Pan-Africa (French) | Paid and free |

This app is free, so the Pan-Africa (English) group is available to it, and Pan-Africa
(English) is the group that carries Ethiopia. Country lists are revised by Samsung from
time to time, so confirm membership in the Seller Portal country picker when the listing
is created. The same free-only rule is why the price is set to zero in every country.

### 5. Register the app

From Seller Portal, add a new app and fill in the listing. The fields, copy and graphics
are in [the Galaxy Store listing](galaxy-listing.md).

The **Binary** tab is where the app is uploaded:

- The binary is the Galaxy Store APK, built with `npm run android:apk:galaxy`, which
  installs under `com.keyrulebell.grade12exam.samsung` so it can sit beside the Google
  Play install rather than replacing it.
- The upload is an **APK signed with our own release key**. Galaxy Store accepts AAB as
  well, but an AAB upload puts the signing key into Galaxy Store's key management system
  and has Galaxy Store re-sign the app. The reasoning is in
  [Galaxy Store signing and the package name](galaxy-app-signing.md).
- The signing key is selected on this tab. The release keystore and its backup rules are
  in [Play App Signing and the upload key](play-app-signing.md).
- Select the supported devices and the countries or groups to distribute in.

### 6. The data and privacy questions

The registration asks the same facts as the Play Data safety form, and the answers and
reasons are in [Galaxy Store signing and the package name](galaxy-app-signing.md).

The privacy policy at
<https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/privacy.html> must be
live and public when the app is submitted. It names both package names, so it covers
either listing.

### 7. Review and publication

Samsung reviews the app against its [App Distribution
Guide](https://developer.samsung.com/galaxy-store/distribution-guide.html). The guide
covers performance, usability and metadata. The listing in
[the Galaxy Store listing](galaxy-listing.md) is written to those rules.

**Samsung does not publish an app review time**, so no estimate is given here.

After review, the app can be published, and Seller Portal supports staged publication and
promotion between tracks.

## Package-name registration, and the one name that is not ours

Google's Android developer verification programme registers Play package names against
the developer. The Play package `com.keyrulebell.grade12exam` is covered by the steps in
[Getting the app live on Google Play](play-launch.md).

The Galaxy Store package `com.keyrulebell.grade12exam.samsung` is a different package
that Google Play never sees, because it is not distributed through Play. Check on a real
device that the Galaxy Store install behaves as expected after any future change to the
developer verification rules.

## What is left, and who does it

| Step | Who | Blocking? | Done? |
| --- | --- | --- | --- |
| Create the Samsung account, set the country | Owner | Yes | **Yes** — account active, country Ethiopia |
| Register with Seller Portal, pick the member type | Owner | Yes | **Yes** — Private Seller, Free Distribution Seller |
| Register the business, obtain certificate and TIN | Owner | Yes | **No** |
| Claim the D-U-N-S® number | Owner | Yes | **No** — free, up to 30 business days |
| Apply for commercial seller status | Owner | Yes, longest lead | **No** — blocked on the steps above |
| Publish the repository so the policy URL is live | Owner | Yes | **Yes** — live on GitHub Pages |
| Build the Galaxy Store APK | Development | Yes | Build script ready: `npm run android:apk:galaxy` |
| Register the app, upload the binary, pick countries | Owner in Seller Portal | Yes | Blocked until the status change is approved |
| Answer the data and privacy questions | Owner | Yes | Ready to paste from `galaxy-app-signing.md` |
| Wait for review and publish | Samsung, then owner | Yes | Not yet |

### The binary

The APK is built with `npm run android:apk:galaxy` and written to:

```
android/app/build/outputs/apk/galaxy/app-release-samsung.apk
```

It is signed with the release key, package
`com.keyrulebell.grade12exam.samsung`, version `1 (1.0)`, `targetSdk 37`, `minSdk 26`.
The SHA-256 of the file changes every time it is rebuilt, so check the file's own digest
on the day of upload.

On the Binary tab, answer **No** to "does the app use Google Mobile Services". The app has
no `play-services` dependency and no `google-services.json`.

Samsung allows only letters, digits, underscores and hyphens in the binary filename, with
no spaces. `app-release-samsung.apk` satisfies that.

## Official sources

- [Get started in Galaxy Store](https://developer.samsung.com/galaxy-store/prepare.html) — the Samsung account, the Seller Portal registration and commercial seller status
- [Register your app in Seller Portal](https://developer.samsung.com/galaxy-store/launch.html) — the registration tabs, the binary upload and the signing key
- [App Binary Registration](https://seller.samsungapps.com/guidePopup.as?numcid=0201020000&localeLanguage=en) — binary rules
- [App Distribution Guide](https://developer.samsung.com/galaxy-store/distribution-guide.html) — the review criteria
- [FAQ](https://developer.samsung.com/galaxy-store/faq.html) — AAB support, target API level and 64-bit requirement
- [Cross-Store Updates](https://developer.samsung.com/galaxy-store/cross-store-updates.html) — the package-name decision
- [Content Publish API reference](https://developer.samsung.com/galaxy-store/galaxy-store-developer-api/content-publish-api/reference.html) — listing field limits and country/group codes
- [16KB page size and target SDK notice](https://seller.samsungapps.com/notice/getNoticeDetail.as?csNoticeID=0000009956) — requirement effective 1 February 2027
- [64-bit and target API level notice](https://seller.samsungapps.com/notice/getNoticeDetail.as?csNoticeID=0000007772) — requirement in force since 1 November 2023
- [Country and region notice](https://seller.samsungapps.com/notice/getNoticeDetail.as?csNoticeID=0000004723) — country groups including Pan-Africa (English)
- [Points to Consider Before App Registration](https://seller.samsungapps.com/getSellerGuide.as#/0201080000) — frequent reasons for review failure
- [App Binary Registration](https://seller.samsungapps.com/getSellerGuide.as#/0201060000) — binary rules, GMS question, filename rules
- [Enter Data Safety Information](https://seller.samsungapps.com/getSellerGuide.as#/0201100000) — data safety questions and privacy policy URL
- [Entering information on country/region and price](https://seller.samsungapps.com/getSellerGuide.as#/0201070000) — country selection and pricing
