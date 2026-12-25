import { expect, test } from '@playwright/test';

test('public map supports focus, switching and the existing editor entry', async ({ page }) => {
	await page.goto('/');
	const group = page.getByRole('group', { name: 'Trace a connection' });
	const context = group.getByRole('radio', { name: /diagram\.manef\.dev/ });
	const shell = group.getByRole('radio', { name: /mso\.manef\.dev/ });
	await expect(context).toBeChecked();
	await context.focus();
	await context.press('ArrowDown');
	await expect(shell).toBeChecked();
	await expect(group.getByText('MSO opens a desktop', { exact: false })).toBeVisible();
	await expect(group.getByText('Diagram maps dependencies', { exact: false })).toBeHidden();
	await context.click();
	await expect(context).toBeChecked();
	await expect(group.getByText('Diagram maps dependencies', { exact: false })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
		true
	);
	await page.getByRole('link', { name: 'Start mapping', exact: true }).click();
	await expect(page).toHaveURL(/\/app\/?$/);
});

test('the unconfigured health probe is private and independent of the public guide', async ({
	request
}) => {
	const probe = await request.get('/api/backend/health');
	expect(probe.status()).toBe(503);
	expect(probe.headers()['cache-control']).toBe('no-store');
	expect(probe.headers()['x-robots-tag']).toBe('noindex');
	expect(await probe.json()).toEqual({ error: 'Rust health service is not configured.' });
	expect((await request.get('/guide')).status()).toBe(200);
});
