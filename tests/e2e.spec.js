const { test, expect } = require('@playwright/test');

test.describe('IT Incident & Status Report Hub E2E', () => {
  test('loads navigation routes, toggles theme, and persists full incident CRUD lifecycle in PostgreSQL', async ({ page }) => {
    const uniqueTitle = `E2E Ingress 502 Failure ${Date.now()}`;

    // 1. Page load & title check
    await page.goto('/');
    await expect(page).toHaveTitle(/IT Incident & Status Report Hub/);
    await expect(page.getByRole('heading', { name: 'Active Incident Triage' })).toBeVisible();

    // 2. Verify secondary views & live 3-tier health
    await page.getByRole('link', { name: 'System Health' }).click();
    await expect(page.getByRole('heading', { name: '3-Tier System Health' })).toBeVisible();
    await expect(page.getByText('Connected')).toBeVisible();

    await page.getByRole('link', { name: 'Service Status' }).click();
    await expect(page.getByRole('heading', { name: 'Live Service Status' })).toBeVisible();

    // 3. Light/Dark theme toggle verification
    await page.getByRole('button', { name: /Switch to Dark mode/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: /Switch to Light mode/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Return to Active Triage
    await page.getByRole('link', { name: 'Active Triage', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Active Incident Triage' })).toBeVisible();

    // 4. Create incident
    await page.getByRole('button', { name: 'Report Incident' }).click();
    const dialog = page.getByRole('dialog', { name: 'Report Incident' });
    await dialog.getByLabel(/Incident Title/i).fill(uniqueTitle);
    await dialog.getByLabel('Severity').selectOption('Critical');
    await dialog.getByLabel('Affected Service').fill('Edge Ingress');
    await dialog.getByLabel(/Operational Impact/i).fill('Automated Playwright verification probe.');
    await dialog.getByRole('button', { name: 'Submit Incident' }).click();

    await expect(page.getByRole('link', { name: uniqueTitle, exact: true })).toBeVisible();

    // 5. Reload page to prove PostgreSQL persistence
    await page.reload();
    const incidentLink = page.getByRole('link', { name: uniqueTitle, exact: true });
    await expect(incidentLink).toBeVisible();

    // 6. Open Detail view & verify persisted audit timeline
    await incidentLink.click();
    await expect(page.getByRole('heading', { name: uniqueTitle })).toBeVisible();
    await expect(page.getByText('CREATED')).toBeVisible();

    // 7. Mark incident as Resolved & verify status badge + reload persistence
    await page.getByRole('button', { name: 'Resolved', exact: true }).click();
    await expect(page.getByText('Status updated to Resolved.')).toBeVisible();
    await page.reload();
    await expect(page.getByText('STATUS_CHANGED')).toBeVisible();

    // 8. Delete test incident to keep database clean
    await page.getByRole('button', { name: 'Delete Incident' }).click();
    await expect(page.getByRole('heading', { name: 'Active Incident Triage' })).toBeVisible();
    await expect(page.getByRole('link', { name: uniqueTitle, exact: true })).toHaveCount(0);
  });
});
