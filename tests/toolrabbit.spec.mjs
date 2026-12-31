import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';

const html = readFileSync(new URL('../index.html', import.meta.url));
const server = createServer((req, res) => {
  if (req.url !== '/') return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
});

// Avoid GPU stalls on headless Windows hosts.
test.use({
  channel: process.env.PW_CHANNEL || undefined,
  launchOptions: { args: process.platform === 'win32' ? ['--disable-gpu'] : [] },
});
test.beforeAll(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
});
test.afterAll(() => { server.close(); });
test.beforeEach(async ({ page }) => {
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
});

const literal = '<b title="引号">A & B</b> &lt;';

test('Markdown 保留标题和加粗，原始 HTML 按文本显示', async ({ page }) => {
  await page.getByText('Markdown预览', { exact: true }).click();
  await page.locator('#md-input').fill(`# 标题\n**${literal}**`);
  const preview = page.locator('#md-preview');
  await expect(preview.locator('h1')).toHaveText('标题');
  await expect(preview.locator('strong')).toHaveText(literal);
  await expect(preview.locator('b')).toHaveCount(0);
});

test('文本对比对相同、删除和新增行都保留原文', async ({ page }) => {
  await page.getByText('文本对比', { exact: true }).click();
  await page.locator('#diff-input1').fill(`${literal}\n旧${literal}`);
  await page.locator('#diff-input2').fill(`${literal}\n新${literal}`);
  await page.getByRole('button', { name: '对比', exact: true }).click();
  const result = page.locator('#diff-result');
  await expect(result.locator('div')).toHaveText([literal, '- 旧' + literal, '+ 新' + literal]);
  await expect(result.locator('b')).toHaveCount(0);
});

test('正则匹配结果和编译错误中的标签都按文本显示', async ({ page }) => {
  await page.getByText('正则测试', { exact: true }).click();
  const pattern = page.locator('#regex-pattern');
  const result = page.locator('#regex-result');
  await page.locator('#regex-text').fill(literal);
  await pattern.fill('.+');
  await expect(result.locator('span')).toHaveText(literal);
  await pattern.fill('(<b>');
  await expect(result).toContainText('❌');
  await expect(result).toContainText('(<b>');
  await expect(result.locator('b')).toHaveCount(0);
});

test('JSON 多次更新后仍可复制，内容不含按钮文字', async ({ page }) => {
  // Capture writes without accessing the developer's system clipboard.
  await page.evaluate(() => {
    navigator.clipboard.writeText = async text => { window.copied = text; };
  });
  await page.getByText('JSON格式化', { exact: true }).click();
  const input = page.locator('#json-input');
  const copy = page.locator('#json-result .copy-btn');
  await input.fill('{');
  await page.getByRole('button', { name: '格式化', exact: true }).click();
  await expect(page.locator('#json-result')).toContainText('无效JSON');
  await expect(copy).toBeVisible();
  const data = { text: '复制 ' + literal };
  await input.fill(JSON.stringify(data));
  await page.getByRole('button', { name: '格式化', exact: true }).click();
  await copy.click();
  expect(await page.evaluate(() => window.copied)).toBe(JSON.stringify(data, null, 2));
});
