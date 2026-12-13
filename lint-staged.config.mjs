export default {
  '**/*.{js,ts,vue,jsx,tsx,md,json,css,scss,html,mjs}':
    'sh -c "pnpm run typecheck && pnpm run lint:fix"'
}
