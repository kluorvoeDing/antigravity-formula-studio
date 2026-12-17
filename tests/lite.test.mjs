// 精簡版提示詞：比完整版短，但每個模組與交付條款都還在。
import { test } from "node:test";
import assert from "node:assert/strict";
import registry from "../data/registry.js";
import { defaultRecipe, allPicked, indexDomain } from "../js/engine/domain.js";
import { applyPreset, sanitize } from "../js/engine/select.js";
import { assemble, hasLite, leadSentences } from "../js/engine/assemble.js";
import { randomRecipe } from "../js/engine/random.js";

const domains = await Promise.all(Object.values(registry).map(async (load) => (await load()).default));

test("leadSentences：取完整句子，短句會接著取下一句", () => {
  assert.equal(leadSentences("短句。第二句補到夠長為止，這裡已經超過三十個字所以會停在這一句的句號。第三句。"), "短句。第二句補到夠長為止，這裡已經超過三十個字所以會停在這一句的句號。");
  assert.equal(leadSentences("沒有句號的文字"), "沒有句號的文字");
});

for (const domain of domains) {
  const recipes = domain.presets.map((preset) => [preset.id, applyPreset(domain, defaultRecipe(domain), preset.id)]);

  if (!hasLite(domain)) {
    test(`[${domain.id}] 不支援精簡版，輸出與完整版相同`, () => {
      for (const [, recipe] of recipes) assert.equal(assemble(domain, { ...recipe, detail: "lite" }).text, assemble(domain, recipe).text);
    });
    continue;
  }

  test(`[${domain.id}] 精簡版較短，且不漏模組、不漏段落`, () => {
    const ix = indexDomain(domain);
    for (const [id, recipe] of recipes) {
      const full = assemble(domain, recipe);
      const lite = assemble(domain, { ...recipe, detail: "lite" });
      assert.ok(lite.text.length < full.text.length * 0.75, `${id}：${lite.text.length} / ${full.text.length}`);
      assert.deepEqual(lite.blocks.map((b) => b.title), full.blocks.map((b) => b.title), id);
      assert.equal(lite.count, full.count, id);
      for (const moduleId of allPicked(recipe)) assert.ok(lite.text.includes(ix.modules.get(moduleId).module.zh), `${id} 少了 ${moduleId}`);
    }
  });

  test(`[${domain.id}] 精簡版保留交付形式的完整要求`, () => {
    const kept = domain.template.sections.flatMap((s) => s.parts).filter((p) => p.keepFull).map((p) => p.category);
    assert.ok(kept.length > 0);
    const ix = indexDomain(domain);
    for (const [id, recipe] of recipes) {
      const { text } = assemble(domain, { ...recipe, detail: "lite" });
      for (const category of kept) for (const moduleId of recipe.picks[category] ?? []) assert.ok(text.includes(ix.modules.get(moduleId).module.prompt), `${id}：${moduleId}`);
    }
  });
}

test("詳細程度：未知值退回完整版，擲骰子與套用配方會保留", () => {
  const domain = domains[0];
  assert.equal(sanitize(domain, { detail: "<b>" }).recipe.detail, "full");
  const lite = { ...defaultRecipe(domain), detail: "lite" };
  assert.equal(sanitize(domain, lite).recipe.detail, "lite");
  assert.equal(applyPreset(domain, lite, domain.presets[0].id).detail, "lite");
  assert.equal(randomRecipe(domain, lite, () => 0.5).detail, "lite");
});
