import { readFile, writeFile } from "fs/promises";
import { createServer } from "http";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const Data_file = path.join(__dirname, "links.json");

const serveFile = async (res, filePath, content_type) => {
  try {
    const data = await readFile(filePath);
    res.writeHead(200, { "Content-Type": content_type });
    res.end(data);
  } catch (error) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("404 not found");
  }
};

const loadlinks = async () => {
  try {
    const data = await readFile(Data_file, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      await writeFile(Data_file, JSON.stringify({}));
      return {};
    }
    throw error;
  }
};

const savelinks = async (link) => {
  await writeFile(Data_file, JSON.stringify(link));
};

const server = createServer(async (req, res) => {
  const links = await loadlinks();

  if (req.method === "GET") {
    if (req.url === "/") {
      return serveFile(res, path.join(__dirname, "index.html"), "text/html");
    } else if (req.url === "/style.css") {
      return serveFile(res, path.join(__dirname, "style.css"), "text/css");
    } else {
      // check if shortCode exists
      const shortCode = req.url.slice(1); // remove leading "/"
      if (links[shortCode]) {
        res.writeHead(302, { Location: links[shortCode] });
        return res.end();
      }
    }
  }

  if (req.method === "POST" && req.url === "/shorten") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", async () => {
      const { url, shortCode } = JSON.parse(body);

      if (!url) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        return res.end("URL is required");
      }

      const finalSC = shortCode || crypto.randomBytes(4).toString("hex");

      if (links[finalSC]) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        return res.end("Short code already exists. Choose another.");
      }

      links[finalSC] = url;
      await savelinks(links);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({ shortUrl: `http://localhost:3003/${finalSC}` })
      );
    });
  }
});

server.listen(3003, () => {
  console.log("Server running at http://localhost:3003");
});
