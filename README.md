# WzyPlay-Data

Repositório oficial de catálogo e configuração do **WzyPlay** (`com.wzyplay.store`), desenvolvido por **Theuswzy**.

## Como colocar no ar (2 minutos)

1. Crie um repositório **público** no GitHub chamado **`WzyPlay-Data`** na conta **`Theuuswzy`**.
2. Suba todo o conteúdo desta pasta para a branch `main`.
3. O workflow `.github/workflows/sync-catalog.yml` atualiza automaticamente o `apps.json` todo dia com apps open-source verificados (IzzyOnDroid v2 + F-Droid v2).
4. Para enviar um aviso para todos os usuários ou forçar atualização do app, edite `config.json` (`announcement`, `notice`, `maintenanceMode`, `latestStoreVersion`, `storeDownloadUrl`).
5. Para aprovar um novo app sugerido por usuários, revise a Issue aberta em `https://github.com/Theuuswzy/WzyPlay-Data/issues` e adicione o JSON ao `apps.json`.
