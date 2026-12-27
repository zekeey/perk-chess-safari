/**
 * Background event page.
 *
 * Its only job is to forward toolbar clicks to the content script, which owns
 * the settings modal. Safari unloads this page when it is idle, so keep it
 * stateless and register every listener synchronously at the top level.
 */
browser.action.onClicked.addListener(async (tab) => {
  try {
    await browser.tabs.sendMessage(tab.id, { action: 'openSettingsModal' });
  } catch (error) {
    // Expected on any tab that is not lichess.org, or where Safari has not been
    // given permission to run the extension: there is no content script to reply.
    console.debug('Perk Chess is not running in this tab:', error);
  }
});
