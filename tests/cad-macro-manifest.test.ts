import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

const root = new URL("../public/macros/", import.meta.url);

type Entry = {
  file: string;
  sha256: string;
  software: "SolidWorks" | "Inventor";
  targetVersion: string;
  entryPoint: string;
  reviewedOn: string;
  nextReviewDue: string;
  runtimeTested: boolean;
  source: { label: string; url: string };
  limitations: { nl: string; en: string };
};

test("CAD macro manifest covers every download and carries an honest review lifecycle", async () => {
  const manifest = JSON.parse(await readFile(new URL("manifest.json", root), "utf8")) as {
    macros: Entry[];
  };
  const files = (await readdir(root)).filter((file) => file.endsWith(".bas")).sort();
  const entries = [...manifest.macros].sort((a, b) => a.file.localeCompare(b.file));

  assert.deepEqual(
    entries.map((entry) => entry.file),
    files,
  );
  assert.equal(new Set(entries.map((entry) => entry.file)).size, files.length);

  const today = new Date().toISOString().slice(0, 10);
  for (const entry of entries) {
    assert.match(entry.reviewedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(entry.nextReviewDue, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(entry.nextReviewDue > entry.reviewedOn, `${entry.file}: invalid review interval`);
    assert.ok(entry.nextReviewDue >= today, `${entry.file}: static review is overdue`);
    assert.equal(
      entry.runtimeTested,
      false,
      `${entry.file}: runtime validation needs recorded CAD evidence`,
    );
    assert.match(entry.sha256, /^[a-f0-9]{64}$/);
    assert.equal(entry.targetVersion, "2024");
    assert.ok(
      entry.source.url.startsWith("https://help."),
      `${entry.file}: official API source required`,
    );
    assert.ok(entry.limitations.nl.length > 40 && entry.limitations.en.length > 40);
  }
});

test("CAD macros use the declared host API and expose their declared entry point", async () => {
  const manifest = JSON.parse(await readFile(new URL("manifest.json", root), "utf8")) as {
    macros: Entry[];
  };

  for (const entry of manifest.macros) {
    const bytes = await readFile(join(root.pathname, entry.file));
    const source = bytes.toString("utf8");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), entry.sha256);
    assert.match(source, /^Attribute VB_Name = "[^"]+"/);
    assert.match(source, /Option Explicit/);
    assert.match(source, new RegExp(`Sub\\s+${entry.entryPoint}\\s*\\(`, "i"));
    if (entry.software === "SolidWorks") {
      assert.match(entry.file, /^solidworks-/);
      assert.match(source, /(?:Application\.SldWorks|SldWorks\.)/);
      assert.doesNotMatch(source, /ThisApplication/);
    } else {
      assert.match(entry.file, /^inventor-/);
      assert.match(source, /ThisApplication/);
      assert.doesNotMatch(source, /SldWorks\./i);
    }
  }
});

test("batch PDF exports preflight duplicate names and skip existing destinations", async () => {
  for (const host of ["solidworks", "inventor"]) {
    const source = await readFile(new URL(host + "-batch-pdf.bas", root), "utf8");
    const count = source.indexOf("targets(destination) = CLng(targets(destination)) + 1");
    const check = source.indexOf(
      "targets(pdfPath) <> 1 Or fs.FileExists(pdfPath) Or fs.FolderExists(pdfPath)",
    );
    const save = source.indexOf(host === "solidworks" ? ".Extension.SaveAs(" : ".SaveCopyAs(");
    assert.match(source, /targets.CompareMode = vbTextCompare/);
    assert.ok(count >= 0 && count < check && check < save);
    assert.match(source.slice(check, save), /GoTo ReportSkip/);
    if (host === "solidworks") {
      assert.match(
        source.slice(save),
        /saveErrors, saveWarnings\)\s+If saveWarnings <> 0 Then\s+failures = [^\n]+saveWarnings\s+Debug.Print [^\n]+saveWarnings/,
      );
    }
  }
});

test("every macro belongs to a searchable task and batch PDF reports distinguish per-file outcomes", async () => {
  const { macros } = JSON.parse(await readFile(new URL("manifest.json", root), "utf8"));
  for (const { file, task } of macros) {
    assert.ok(["step", "pdf", "dxf", "properties", "save", "report"].includes(task), file);
    if (!file.endsWith("-batch-pdf.bas")) continue;
    const source = await readFile(new URL(file, root), "utf8");
    assert.match(source, /Private Sub ExportOne[\s\S]*On Error GoTo ExportFailed/);
    assert.match(source, /geen opgeslagen bronpad/);
    assert.match(source, /Err.Number & " - " & Err.Description/);
    assert.match(source, /Debug.Print sourceName & " - " & reason/);
    assert.match(
      source,
      /If Not fs.FileExists\(pdfPath\)[\s\S]*GetFile\(pdfPath\).Size = 0[\s\S]*exported = exported \+ 1/,
    );
  }
});

test("SolidWorks DXF is quarantined and validates the export before publishing", async () => {
  const name = "solidworks-flat-pattern-dxf.bas";
  assert.ok(!(await readdir(root)).includes(name));
  const source = await readFile(new URL("../../cad/quarantine/" + name, root), "utf8");
  assert.doesNotMatch(source, /\.SaveAs|\.Save3|\.CopyFile|On Error Resume Next/i);
  const steps = [
    "On Error GoTo Failed",
    "If model.GetType <> swDocPART",
    "If Not fs.FileExists(docPath)",
    "If model.GetSaveFlag",
    "If fs.FileExists(target) Or fs.FolderExists(target)",
    "If UBound(bodies) <> LBound(bodies)",
    "If Not body.IsSheetMetal",
    "If Not flat Is Nothing Then Err.Raise",
    "If flat Is Nothing Then Err.Raise",
    "stage = fs.CreateFolder",
    "configName = model.ConfigurationManager.ActiveConfiguration.Name",
    "wasSuppressed = flat.IsSuppressed",
    "checkState = True",
    "If Not model.EditRebuild3 Then Err.Raise",
    "If Not part.ExportToDWG2(tempPath, docPath, swExportToDWG_ExportSheetMetal",
    "If Not fs.FileExists(tempPath)",
    "If fs.GetFile(tempPath).Size = 0",
    "GoTo Finish",
    "Failed:",
    "problem = Err.Number",
    "Resume Finish",
    "Finish:",
    "If checkState Then",
    "If Not RestoreState(model, flat, configName, wasSuppressed) Then",
    "problem = problem &",
    'If problem = "" Then fs.MoveFile tempPath, target',
    "RmDir stage",
    "Private Function RestoreState",
    "If Not model.ShowConfiguration2(configName)",
    "If flat.IsSuppressed <> wasSuppressed Then",
    "If Not flat.SetSuppression2(action, swThisConfiguration, Empty)",
    "If Not model.EditRebuild3 Then Exit Function",
    "RestoreState = (flat.IsSuppressed = wasSuppressed And model.ConfigurationManager.ActiveConfiguration.Name = configName)",
  ];
  let previous = -1;
  for (const step of steps) {
    const index = source.indexOf(step, previous + 1);
    assert.ok(index > previous, `missing or out of order: ${step}`);
    previous = index;
  }
});
