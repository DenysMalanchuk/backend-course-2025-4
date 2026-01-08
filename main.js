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
    let mfo = url.searchParams.get("mfo");
    let normal = url.searchParams.get("normal");

    let banks = json.banks;
    if (normal === "true") {
      banks = banks.filter(b => b.COD_STATE === 1);
    }

    let result = banks.map(b => {
      let obj = {};
      if (mfo === "true") obj.mfo_code = b.MFO;
      obj.name = b.NAME;
      obj.state_code = b.COD_STATE;
      return obj;
    });

    const builder = new XMLBuilder();
    const xml = builder.build({ banks: { bank: result } });

    res.writeHead(200, { "Content-Type": "application/xml" });
    res.end(xml);
  });
}).listen(options.port, options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}/`);
});
// TODO: Додати логування запитів
