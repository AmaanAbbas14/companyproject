const fs = require("fs");
const path = require("path");

const TEMPLATE_DIR = path.resolve(__dirname, "../../shared/prompt-templates");

const cache = new Map();

function loadTemplateGroup(groupName) {
  if (cache.has(groupName)) {
    return cache.get(groupName);
  }

  const filePath = path.join(TEMPLATE_DIR, `${groupName}.json`);
  const templates = JSON.parse(fs.readFileSync(filePath, "utf8"));
  cache.set(groupName, templates);
  return templates;
}

function interpolate(template, variables = {}) {
  return String(template).replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (variables[key] === undefined || variables[key] === null) {
      return "";
    }
    return String(variables[key]);
  });
}

function renderTemplate(groupName, templateKey, variables = {}) {
  const group = loadTemplateGroup(groupName);
  const template = group[templateKey];

  if (!template) {
    throw new Error(`Prompt template not found: ${groupName}.${templateKey}`);
  }

  return Object.fromEntries(
    Object.entries(template).map(([field, value]) => [field, interpolate(value, variables)])
  );
}

module.exports = {
  renderTemplate
};
