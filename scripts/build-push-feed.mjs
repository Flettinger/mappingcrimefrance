import { readFile, writeFile } from "node:fs/promises";
import ts from "typescript";

const page = new URL("../src/app/page.tsx", import.meta.url);
const source = ts.createSourceFile(page.pathname, await readFile(page, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declaration = source.statements.filter(ts.isVariableStatement)
  .flatMap((statement) => [...statement.declarationList.declarations])
  .find((entry) => ts.isIdentifier(entry.name) && entry.name.text === "publicReports");

if (!declaration?.initializer || !ts.isArrayLiteralExpression(declaration.initializer)) {
  throw new Error("Liste des alertes publiques introuvable.");
}

function readNumber(report, key) {
  const field = report.properties.find((entry) => ts.isPropertyAssignment(entry) &&
    (ts.isIdentifier(entry.name) || ts.isStringLiteral(entry.name)) && entry.name.text === key);
  if (!field) throw new Error("Coordonnée ou identifiant manquant : " + key);
  const value = Number(field.initializer.getText(source));
  if (!Number.isFinite(value)) throw new Error("Valeur non numérique : " + key);
  return value;
}

const reports = declaration.initializer.elements.map((report) => {
  if (!ts.isObjectLiteralExpression(report)) throw new Error("Fiche publique invalide.");
  const id = readNumber(report, "id");
  const latitude = readNumber(report, "latitude");
  const longitude = readNumber(report, "longitude");
  if (!Number.isSafeInteger(id) || id >= 0 || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new Error("Fiche publique invalide : " + id);
  }
  return { id, latitude, longitude };
});

if (!reports.length || new Set(reports.map((report) => report.id)).size !== reports.length) {
  throw new Error("Flux vide ou identifiants en double.");
}

await writeFile(new URL("../public/alertes-publiees.json", import.meta.url), JSON.stringify(reports) + "\n");
