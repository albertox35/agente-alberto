"use strict";
const { redact } = require("./redact");

class GitHubClient {
  constructor(config) {
    this.owner = config.owner;
    this.repo = config.repo;
    this.branch = config.branch || "main";
    this.token = config.token;
    this.base = `https://api.github.com/repos/${this.owner}/${this.repo}`;
  }
  headers(extra={}) {
    return {
      Accept:"application/vnd.github+json",
      Authorization:`Bearer ${this.token}`,
      "X-GitHub-Api-Version":"2022-11-28",
      "User-Agent":"Agente-Alberto",
      ...extra
    };
  }
  async request(url, options={}) {
    const response = await fetch(url,{...options,headers:this.headers(options.headers || {})});
    const text = await response.text();
    let payload = null;
    if (text) {
      try { payload = JSON.parse(text); } catch { payload = text; }
    }
    if (!response.ok) {
      const message = typeof payload === "object" && payload?.message ? payload.message : String(payload || response.statusText);
      throw new Error(`GitHub ${response.status}: ${redact(message)}`);
    }
    return payload;
  }
  async listPendingTasks() {
    const url = `${this.base}/contents/tasks/pending?ref=${encodeURIComponent(this.branch)}`;
    try {
      const items = await this.request(url);
      return Array.isArray(items) ? items.filter(x => x.type==="file" && x.name.endsWith(".json")).sort((a,b)=>a.name.localeCompare(b.name)) : [];
    } catch (error) {
      if (String(error.message).includes("GitHub 404")) return [];
      throw error;
    }
  }
  async getJsonFile(path) {
    const url = `${this.base}/contents/${encodeURIComponent(path).replace(/%2F/g,"/")}?ref=${encodeURIComponent(this.branch)}`;
    const payload = await this.request(url);
    return { data: JSON.parse(Buffer.from(payload.content,"base64").toString("utf8")), sha: payload.sha };
  }
  async putJsonFile(path, data, message) {
    const url = `${this.base}/contents/${encodeURIComponent(path).replace(/%2F/g,"/")}`;
    return this.request(url,{
      method:"PUT",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message,content:Buffer.from(JSON.stringify(data,null,2),"utf8").toString("base64"),branch:this.branch})
    });
  }
  async deleteFile(path, sha, message) {
    const url = `${this.base}/contents/${encodeURIComponent(path).replace(/%2F/g,"/")}`;
    return this.request(url,{
      method:"DELETE",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message,sha,branch:this.branch})
    });
  }
}
module.exports = { GitHubClient };
