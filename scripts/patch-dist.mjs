/*
 * Post-build patch for dist/index.html.
 *
 * ZCode Sites (and some other hosts) inject a badge <script> before the first
 * "</body>" marker in the HTML. jsPDF's bundled html2canvas contains the
 * literal string "</body></html>" inside JavaScript, so the injector hits the
 * string first and breaks the inline module script with a SyntaxError.
 *
 * Escaping the slash ("<\/body><\/html>") keeps the JS runtime value identical
 * while hiding the marker from naive HTML injectors.
 */
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../dist/index.html", import.meta.url);
let html = readFileSync(file, "utf8");
const before = html;
html = html.replaceAll("</body></html>", "<\\/body><\\/html>");
if (html !== before) {
  writeFileSync(file, html);
  const count = (before.match(/<\/body><\/html>/g) || []).length;
  console.log(`patch-dist: escaped ${count} "</body></html>" marker(s) inside inline JS`);
} else {
  console.log("patch-dist: nothing to patch");
}
