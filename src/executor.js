"use strict";
const { spawn } = require("child_process");
const { redact } = require("./redact");

function trim(text, maxChars) {
  const safe = redact(text);
  return safe.length <= maxChars ? safe : safe.slice(0, maxChars) + "\n[Salida truncada]";
}

function runCommand({ shell, command, cwd, timeoutMs, maxOutputChars }) {
  return new Promise((resolve) => {
    const start = Date.now();
    let stdout = "";
    let stderr = "";
    let done = false;

    const executable = shell === "cmd" ? "cmd.exe" : "powershell.exe";
    const args = shell === "cmd"
      ? ["/d", "/s", "/c", `chcp 65001>nul & ${command}`]
      : ["-NoLogo","-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-Command",
         "$OutputEncoding=[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false);" + command];

    const child = spawn(executable, args, { cwd: cwd || undefined, windowsHide: true, shell: false });

    child.stdout.on("data", d => stdout += d.toString("utf8"));
    child.stderr.on("data", d => stderr += d.toString("utf8"));

    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      child.kill();
      resolve({ ok:false, exitCode:-1, stdout:trim(stdout,maxOutputChars), stderr:trim(stderr+"\nTiempo agotado",maxOutputChars), timedOut:true, durationMs:Date.now()-start });
    }, timeoutMs);

    child.on("error", error => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ ok:false, exitCode:127, stdout:trim(stdout,maxOutputChars), stderr:trim(error.message,maxOutputChars), timedOut:false, durationMs:Date.now()-start });
    });

    child.on("close", code => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ ok:code===0, exitCode:code ?? -1, stdout:trim(stdout,maxOutputChars), stderr:trim(stderr,maxOutputChars), timedOut:false, durationMs:Date.now()-start });
    });
  });
}
module.exports = { runCommand };
