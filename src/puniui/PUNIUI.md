# PuniUI

Tema e componentes da [PuniUI](https://github.com/carloshrabelo/puniui), copiados para cá como no shadcn/ui: o app
usa os arquivos do repositório da PuniUI **sem alterações**, na mesma estrutura de pastas (`components/ui`, `hooks`,
`lib`, `styles`), para que os imports relativos entre eles continuem valendo.

- O commit de origem está em `VERSION`.
- Não edite estes arquivos: uma mudança vai para a PuniUI e volta com a sincronização. O tema do app (cores e fontes)
  fica em `src/theme/theme.css`, importado depois do tema da PuniUI.
- Formatação, lint e knip ignoram esta pasta (são feitos na PuniUI).

## Sincronizar

```sh
pnpm sync:puniui ../puniui   # caminho de um checkout da PuniUI
pnpm typecheck && pnpm test
```

O script (`scripts/sync-puniui.ts`) copia os arquivos de `ENTRIES` e tudo o que eles importam. Para usar um componente
novo da PuniUI, acrescente o arquivo a `ENTRIES` e sincronize.
