The app chrome above the content column. Only 36px tall. Do not put filters, search or page titles in it; those belong in the page's first Card.

```jsx
<Topbar userName="Alex Morgan" onProfile={goProfile} onLogout={logout}
  actions={<FireAlarmButton />} />
```

The only other thing it carries is the fire alarm. `FireAlarmButton` and `AlarmBanner` below stand for compositions, not design-system exports: see `FireAlarmControl` and `AlarmBanner` in `ui_kits/admin/AppShell.jsx`. While the alarm is active, pass `alarm` and put the banner (warning icon + `Fire alarm is active`) in `children`: the bar turns `--el-color-danger` and the username turns white. This is the one place `danger` marks a state rather than a destructive action.

```jsx
<Topbar alarm userName="Alex Morgan" onProfile={goProfile} onLogout={logout}
  actions={<FireAlarmButton active />}>
  <AlarmBanner />
</Topbar>
```
