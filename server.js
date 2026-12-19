const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const helmet = require("helmet");
const multer = require("multer");

const ROOT = __dirname;
const PRIVATE_ROOT = path.join(ROOT, "private-data");
const SUBMISSIONS_DIR = path.join(PRIVATE_ROOT, "submissions");
const UPLOADS_DIR = path.join(PRIVATE_ROOT, "uploads");
const ASSETS_DIR = path.join(ROOT, "assets");
const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 3000);
const EXPECTED_ORIGIN = `http://${HOST}:${PORT}`;
const ALLOWED_ASSETS = new Set(["archive-desk.svg", "delta-route.svg", "memorial-light.svg"]);
const SUBJECTS = new Set(["contribution", "oral-history", "research", "other"]);
const FILE_TYPES = new Map([
  [".jpg", ["image/jpeg"]],
  [".jpeg", ["image/jpeg"]],
  [".png", ["image/png"]],
  [".pdf", ["application/pdf"]],
  [".tif", ["image/tiff"]],
  [".tiff", ["image/tiff"]],
  [".mp3", ["audio/mpeg"]],
  [".mp4", ["video/mp4"]],
  [".wav", ["audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave"]]
]);
const contactEmail = (process.env.ARCHIVE_CONTACT_EMAIL || "").trim();

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}
if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contactEmail)) {
  throw new Error("ARCHIVE_CONTACT_EMAIL must be a valid email address.");
}

const app = express();
const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, UPLOADS_DIR),
    filename: (_request, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      callback(null, `${crypto.randomUUID()}${extension}`);
    }
  }),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 6,
    fieldSize: 4000,
    parts: 8
  },
  fileFilter: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const acceptedMimeTypes = FILE_TYPES.get(extension);
    if (!acceptedMimeTypes || !acceptedMimeTypes.includes(file.mimetype)) {
      callback(new Error("Unsupported file type. Choose a JPG, PNG, TIFF, PDF, MP3, WAV, or MP4 file."));
      return;
    }
    callback(null, true);
  }
});

app.disable("x-powered-by");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      connectSrc: [
        "'self'",
        "https://*.tawk.to",
        "wss://*.tawk.to",
        "https://*.tawk.link",
        "wss://*.tawk.link"
      ],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://*.tawk.to", "https://*.tawk.link"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      frameSrc: ["'self'", "https://*.tawk.to", "https://*.tawk.link"],
      imgSrc: ["'self'", "data:", "https://*.tawk.to", "https://*.tawk.link", "https://cdn.jsdelivr.net"],
      mediaSrc: ["'self'", "blob:", "https://*.tawk.to", "https://*.tawk.link"],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", "https://embed.tawk.to", "https://*.tawk.to", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://*.tawk.to", "https://*.tawk.link"],
      styleSrcAttr: ["'unsafe-inline'"],
      upgradeInsecureRequests: null
    }
  }
}));

app.get("/", (_request, response) => response.sendFile(path.join(ROOT, "index.html")));
app.get("/styles.css", (_request, response) => response.sendFile(path.join(ROOT, "styles.css")));
app.get("/app.js", (_request, response) => response.sendFile(path.join(ROOT, "app.js")));
app.get("/chat.js", (_request, response) => response.sendFile(path.join(ROOT, "chat.js")));
app.get("/assets/:filename", (request, response, next) => {
  if (!ALLOWED_ASSETS.has(request.params.filename)) {
    response.sendStatus(404);
    return;
  }
  response.sendFile(path.join(ASSETS_DIR, request.params.filename), (error) => {
    if (error) next(error);
  });
});

app.get("/api/config", (_request, response) => {
  response.set("Cache-Control", "no-store").json({ contactEmail: contactEmail || null });
});

async function saveContribution(request, response) {
  const name = typeof request.body.name === "string" ? request.body.name.trim() : "";
  const email = typeof request.body.email === "string" ? request.body.email.trim() : "";
  const subject = typeof request.body.subject === "string" ? request.body.subject : "";
  const message = typeof request.body.message === "string" ? request.body.message.trim() : "";
  const consent = request.body.consent === "yes";
  const honeypot = typeof request.body.website === "string" ? request.body.website.trim() : "";

  if (honeypot) {
    if (request.file) await fs.rm(request.file.path, { force: true });
    response.status(400).json({ error: "The submission could not be accepted." });
    return;
  }

  const validationError = !name || name.length > 100
    ? "Enter a name of 1 to 100 characters."
    : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254
      ? "Enter a valid email address."
      : !SUBJECTS.has(subject)
        ? "Choose a valid enquiry topic."
        : message.length < 10 || message.length > 3000
          ? "Enter a message between 10 and 3,000 characters."
          : !consent
            ? "Consent is required before saving a contribution."
            : null;

  if (validationError) {
    if (request.file) await fs.rm(request.file.path, { force: true });
    response.status(400).json({ error: validationError });
    return;
  }

  const id = crypto.randomUUID();
  const submission = {
    id,
    receivedAt: new Date().toISOString(),
    name,
    email,
    subject,
    message,
    attachment: request.file
      ? {
          storedName: path.basename(request.file.filename),
          originalName: request.file.originalname.replace(/[\\/]/g, "_").replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 160),
          mimeType: request.file.mimetype,
          sizeBytes: request.file.size
        }
      : null
  };
  const temporaryPath = path.join(SUBMISSIONS_DIR, `${id}.tmp`);
  const finalPath = path.join(SUBMISSIONS_DIR, `${id}.json`);

  try {
    await fs.writeFile(temporaryPath, JSON.stringify(submission, null, 2), { flag: "wx" });
    await fs.rename(temporaryPath, finalPath);
  } catch (error) {
    try {
      await fs.rm(temporaryPath, { force: true });
      if (request.file) await fs.rm(request.file.path, { force: true });
    } catch (cleanupError) {
      console.error("Could not remove an incomplete contribution:", cleanupError);
    }
    throw error;
  }

  response.status(201).json({ reference: id.slice(0, 8) });
}

app.post(
  "/api/contributions",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many submissions. Please wait a while and try again." }
  }),
  (request, response, next) => {
    const origin = request.get("origin");
    if (origin && origin !== EXPECTED_ORIGIN) {
      response.status(403).json({ error: "This submission did not come from this local archive site." });
      return;
    }

    upload.single("attachment")(request, response, (uploadError) => {
      if (uploadError) {
        const status = uploadError instanceof multer.MulterError && uploadError.code === "LIMIT_FILE_SIZE"
          ? 413
          : 400;
        response.status(status).json({ error: uploadError.message });
        return;
      }
      saveContribution(request, response).catch(next);
    });
  }
);

app.use((_request, response) => response.sendStatus(404));
app.use((error, _request, response, _next) => {
  console.error("Local archive server error:", error);
  if (response.headersSent) return;
  response.status(500).json({ error: "The server could not complete the request. Check the local server log." });
});

async function start() {
  await fs.mkdir(SUBMISSIONS_DIR, { recursive: true, mode: 0o700 });
  await fs.mkdir(UPLOADS_DIR, { recursive: true, mode: 0o700 });
  const server = http.createServer(app);
  server.listen(PORT, HOST, () => {
    console.log(`Liberation War Archive listening at ${EXPECTED_ORIGIN}`);
    console.log(`Private submissions are stored in: ${PRIVATE_ROOT}`);
    if (!contactEmail) console.log("ARCHIVE_CONTACT_EMAIL is not set; the contact address will be shown as unconfigured.");
  });
  server.on("error", (error) => {
    console.error("Could not start the local archive server:", error.message);
    process.exitCode = 1;
  });
}

start().catch((error) => {
  console.error("Could not prepare private archive storage:", error.message);
  process.exitCode = 1;
});
