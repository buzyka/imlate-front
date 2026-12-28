/**
 * Back after Logout can restore the signed-in page from the browser's back-forward cache, with
 * the old screen and its data still rendered. When a page comes back from that cache and there
 * is no session any more, reload it so the router sends it to Login.
 */
export function reloadSignedOutPageOnRestore({ hasSession, win = window }) {
  const onPageShow = (event) => {
    if (event.persisted && !hasSession()) win.location.reload()
  }
  win.addEventListener('pageshow', onPageShow)
  return () => win.removeEventListener('pageshow', onPageShow)
}
