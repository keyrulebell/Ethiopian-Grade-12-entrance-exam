# Permission request to temari.et

Ready to send. The short version is the email; the longer version is the same ask in
writing, for the record. Replace the placeholders before sending.

---

## Where to send it

Use the contact channel published on temari.et, or reply to the paper pages where the
PDFs are hosted, and copy yourself so the written reply lands in your own inbox.
**Keep the reply.** It is the evidence the permission record requires.

---

## Email (short form)

```text
Subject: Permission request — reusing your Grade 12 entrance exam papers and answer keys

Hello,

I am the developer of a free practice app for the Ethiopian Grade 12 university entrance
exam (EUEE / matric):

  https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/
  https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam

I would like written permission to reproduce, in a future release of that app, the
question text and the published answer key from the Grade 12 entrance exam papers you
publish at https://temari.et/exam-prep/grade-12 (2010 to 2018 E.C.).

What I would do with it:

- reproduce the question text and the published answer key exactly as published;
- link each question back to the exact paper, booklet, round or stream it came from;
- credit temari.et by name in the app and release notes, with a link to the source paper;
- keep the app free, with no sign-up, no advertising and nothing for sale.

What I am not asking for and will not do:

- I will not republish your PDFs themselves;
- I will not charge for it, place it behind a paywall, or gate it behind an account;
- I will not use it for advertising or for any commercial purpose.

The explanations attached to each question are written by me to show the working behind
the published answer; they are not copied from your answer key.

At the moment I have not found a statement on temari.et saying whether the papers may be
redistributed, so I have taken the sourced questions and the published answers off the
public site and am holding them privately until I hear from you. If permission is granted
they can be included in a later release unchanged; if it is not, they stay out.

Could you confirm in writing — an email reply is fine — whether I may reuse the question
text and the published answers with attribution and a link back to each source paper?
If there are conditions you want attached (exact wording for the credit, a licence you
would prefer, a no-ads commitment, or a takedown if you change your mind), please state
them and I will follow them.

Thank you for your time.

Best regards,
[YOUR NAME]
[YOUR EMAIL]
https://github.com/keyrulebell
```

---

## Letter (long form)

```text
Subject: Written permission request — reuse of the Grade 12 entrance exam papers and
answer keys published on temari.et

To whom it may concern at temari.et,

I am writing to request written permission to reuse material that temari.et publishes.

1. Who I am

I am the developer and sole maintainer of a free practice application for the Ethiopian
Grade 12 university entrance exam (also known as the EUEE or the matric examination). The
application is free to use, needs no account and works offline:

  https://keyrulebell.github.io/Ethiopian-Grade-12-entrance-exam/
  https://github.com/keyrulebell/Ethiopian-Grade-12-entrance-exam

The application is used by students who want to practise with real past-paper questions
and the answer keys published with them.

2. What I am asking to reuse

The question papers and the published answer keys for the Grade 12 entrance exam
published under https://temari.et/exam-prep/grade-12, covering the 2010 to 2018 E.C.
sittings.

3. The terms I am asking for

- I will reproduce the question text and the published answer key exactly as published
  on temari.et, with no edits to the questions and no changes to the published answers.
- Every question will carry its year, its paper, its original question number and a
  direct link to the paper it came from.
- Every place that carries the material will credit temari.et by name and link back to
  the source paper.
- The material will remain free. There is no paywall, no account, no advertising and
  nothing for sale.
- I will not republish your PDF files themselves.
- If you require the material to be removed later, I will remove it on request.

4. What is already in place

The sourced questions are held privately outside the public repository. Each question
stores its source paper, booklet, round or stream where a paper has more than one
version, and every answer has been checked against the answer key published with that
paper. The worked explanation attached to each question is my own writing, prepared to
show the reasoning behind the published answer; it is not taken from your answer key.

5. Current position

I could not find a statement on temari.et about whether these papers may be redistributed,
and I hold no written permission from you. I have therefore withdrawn the sourced
questions and the published answers from the public site and am keeping them offline
until I hear from you. Nothing in the repository asserts that permission had been
granted. If permission is given, the material can be included in a later release
unchanged; if it is not, it stays out.

6. What I need

A written confirmation, by email if that is easiest, that I may reuse the question text
and the published answers with attribution and a link back to each source paper. If you
want particular conditions attached, please state them clearly and I will adopt them
before releasing anything.

Thank you for considering this request.

Yours faithfully,

[YOUR NAME]
[YOUR EMAIL]
[PHONE / OPTIONAL]
https://github.com/keyrulebell
```

---

## Recording the answer

When the reply arrives, keep the original message in the private archive outside this
repository and record the grant in `docs/source-permission.json`:

```json
{
  "status": "granted",
  "evidence": [
    {
      "type": "email",
      "from": "name of the person who replied",
      "date": "2026-12-30",
      "summary": "Permission to reproduce the question text and published answers with attribution and a link back.",
      "storedAt": "private archive, outside this repository"
    }
  ],
  "grantedOn": "2026-12-30",
  "grantedBy": "name of the person who replied",
  "grantReference": "email subject line or document reference"
}
```

Then verify with `node build.js`. The public repository remains original-practice-only
regardless of the record: any release that uses the licensed material is prepared from
the private archive, with the attribution and source links the permission requires. Keep
the permission evidence itself out of this public repository.
