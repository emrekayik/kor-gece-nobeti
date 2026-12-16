async function bundle() {
  const result = await Bun.build({
    entrypoints: ["./boot.js"],
    minify: true,
    format: "iife",
  });
  if (!result.success) throw new AggregateError(result.logs);
  const js = await result.outputs[0].text();
  const assets = {};
  for (const file of new Bun.Glob("*.{glb,jpg}").scanSync("assets"))
    assets[file.replace(/\.glb$/, "")] = Buffer.from(
      await Bun.file("assets/" + file).arrayBuffer(),
    ).toString("base64");
  const html = (await Bun.file("index.html").text()).replace(
    "<!--game-->",
    () =>
      "<script>globalThis.korAssets=" +
      JSON.stringify(assets) +
      ";</script><script>" +
      js.replaceAll("</script", "<\\/script") +
      "</script>",
  );
  await Bun.write(
    "KOR.html",
    html +
      "\n<!-- " +
      (await Bun.file("THREE-LICENSE.txt").text()) +
      "\n" +
      (await Bun.file("CANNON-LICENSE.txt").text()) +
      " -->",
  );
  return html;
}
await bundle();
if (process.argv.includes("--serve")) {
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 5173,
    async fetch() {
      return new Response(await bundle(), {
        headers: { "Content-Type": "text/html;charset=utf-8" },
      });
    },
  });
  console.log(server.url.href);
}
