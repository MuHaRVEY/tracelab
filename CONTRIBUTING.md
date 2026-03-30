# Contributing

Thanks for checking out TraceLab.

## Local development

```bash
npm install
npm run demo
```

Then open the local URL printed by the demo server.

## Guidelines

- Keep the core package dependency-free.
- Avoid collecting sensitive text by default.
- Prefer composable browser APIs over framework-specific abstractions.
- Add or update tests for behavior changes.
- Keep README examples working.

## Good first issues

- React and Vue adapters
- Replay viewer component
- Audio envelope plugin
- Parquet export adapter
- Session upload adapters for Supabase / Firebase / S3
