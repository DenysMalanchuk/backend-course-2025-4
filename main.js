const fs = require("fs");
const http = require("http");
const { program } = require("commander");
const { XMLBuilder } = require("fast-xml-parser");

program
  .requiredOption("-i, --input <path>", "Input JSON file")
  .requiredOption("-h, --host <host>", "Server host")
  .requiredOption("-p, --port <port>", "Server port");

program.parse(process.argv);
const options = program.opts();

if (!fs.existsSync(options.input)) {
  console.error("Cannot find input file");
  process.exit(1);
}

http.createServer((req, res) => {
  fs.readFile(options.input, "utf8", (err, data) => {
    if (err) {
      res.writeHead(500);
      res.end("Error reading file");
      return;
    }

    let json = JSON.parse(data);
    let url = new URL(req.url, `http://${options.host}:${options.port}`);
    let furnished = url.searchParams.get("furnished");
    let maxPrice = url.searchParams.get("max_price");

    let houses = json.houses;

    if (furnished === "true") {
      houses = houses.filter(h => h.furnishingstatus === "furnished");
    }

    if (maxPrice) {
      const priceLimit = parseFloat(maxPrice);
      houses = houses.filter(h => h.price < priceLimit);
    }

    let result = houses.map(h => ({
      price: h.price,
      area: h.area,
      furnishingstatus: h.furnishingstatus
    }));

    const builder = new XMLBuilder();
    const xml = builder.build({ houses: { house: result } });

    res.writeHead(200, { "Content-Type": "application/xml" });
    res.end(xml);
  });
}).listen(options.port, options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}/`);
});

// TODO: Додати логування запитів
