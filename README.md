![Grade 12 Entrance Exam banner](assets/grade-12-entrance-exam-banner.png)

# Ethiopian Grade 12 Entrance Exam

A browser-based practice simulator for Ethiopia's Grade 12 university entrance exam. It includes question practice, progress tracking, and an optional AI tutor.

## Run locally

Open `index.html` in a modern browser. The app is also packaged in `dist/` for static hosting.

## Rebuild the generated question bank

With Node.js installed, run:

```sh
node build.js
```

This syncs `questions.js` into the marked sections of the root and `dist` HTML files.

## AI tutor

The tutor can use an OpenAI-compatible API endpoint. Configure it in the app; do not commit API keys.

