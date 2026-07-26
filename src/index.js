"use strict";

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { GitHubClient } = require("./github");
const { getPlaybook, allowedPlaybooks } = require("./playbooks");
const { runCommand } = require("./executor");
const { redact } = require("./redact");

const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT,"config.local.json");
const STATE_PATH = path.join(ROOT,"state","processed.json");
fs.mkdirSync(path.join(ROOT,"logs"),{recursive:true});
fs.mkdirSync(path.join(ROOT,"state"),{recursive:true});

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) throw new Error("Falta config.local.json. Ejecuta instalar.ps1 y configurar_github.ps1.");
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH,"utf8"));
  if (!config.github?.token || config.github.token.includes("PEGA_AQUI")) throw new Error("Token no configurado.");
  return config;
}

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_PATH,"utf8")); }
  catch { return {processed:[]}; }
}

function saveState(state) {
  fs.writeFileSync(STATE_PATH,JSON.stringify(state,null,2),"utf8");
}

function ask(q) {
  const rl = readline.createInterface({input:process.stdin,output:process.stdout});
  return new Promise(resolve => rl.question(q,a => {rl.close();resolve(a.trim());}));
}

async function executeTask(task, config) {
  if (!task.id || !task.playbook) throw new Error("La tarea requiere id y playbook.");
  if (!allowedPlaybooks().includes(task.playbook)) throw new Error(`Playbook no permitido: ${task.playbook}`);
  const book = getPlaybook(task.playbook,config);
  console.log("\n"+"=".repeat(65));
  console.log(`TAREA: ${task.title || task.id}`);
  console.log(`PLAYBOOK: ${task.playbook}`);
  book.steps.forEach((s,i)=>console.log(`  ${i+1}. ${s.title}`));
  console.log("=".repeat(65));
  const answer = (await ask("Escribe SI para autorizar: ")).toUpperCase();
  if (answer !== "SI") return {id:task.id,status:"rejected",playbook:task.playbook,rejected_at:new Date().toISOString(),results:[]};

  const results = [];
  for (const s of book.steps) {
    console.log(`Ejecutando: ${s.title}`);
    const r = await runCommand({
      shell:s.shell,
      command:s.command,
      cwd:s.cwd,
      timeoutMs:Number(config.command_timeout_seconds || 120)*1000,
      maxOutputChars:Number(config.max_output_chars || 30000)
    });
    results.push({title:s.title,shell:s.shell,cwd:s.cwd,exit_code:r.exitCode,ok:r.ok,timed_out:r.timedOut,duration_ms:r.durationMs,stdout:r.stdout,stderr:r.stderr});
    console.log(r.ok ? "OK" : `ERROR (${r.exitCode})`);
  }
  return {
    id:task.id,
    title:task.title || task.id,
    playbook:task.playbook,
    status:"completed",
    completed_at:new Date().toISOString(),
    computer:{hostname:process.env.COMPUTERNAME || null,username:process.env.USERNAME || null,node_version:process.version},
    results
  };
}

async function main() {
  const config = loadConfig();
  const state = loadState();
  const client = new GitHubClient(config.github);
  const delay = Math.max(30,Number(config.poll_interval_seconds || 60))*1000;

  console.log("Agente Alberto v0.1.0");
  console.log(`Repositorio: ${config.github.owner}/${config.github.repo}`);
  console.log(`Consulta cada ${delay/1000} segundos.`);

  while (true) {
    try {
      const pending = await client.listPendingTasks();
      for (const item of pending) {
        const taskPath = `tasks/pending/${item.name}`;
        const {data:task,sha} = await client.getJsonFile(taskPath);
        if (state.processed.includes(task.id)) continue;
        const result = await executeTask(task,config);
        await client.putJsonFile(`results/${task.id}.json`,result,`Resultado ${task.id}`);
        await client.deleteFile(taskPath,sha,`Completar tarea ${task.id}`);
        state.processed.push(task.id);
        state.processed = state.processed.slice(-500);
        saveState(state);
        console.log(`Resultado publicado: results/${task.id}.json`);
      }
    } catch (error) {
      console.error(redact(error.message));
    }
    await new Promise(resolve => setTimeout(resolve,delay));
  }
}

main().catch(error => {
  console.error(redact(error.stack || error.message));
  process.exitCode = 1;
});
