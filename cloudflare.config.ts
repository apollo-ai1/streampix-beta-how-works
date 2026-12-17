export default {
  name: "streampix",
  main: "./server.js",
  compatibility_date: "2026-11-20",
  ai: {
    binding: "AI"
  },
  d1_databases: [
    {
      binding: "DB",
      database_name: "streampix-db",
      database_id: "YOUR_CLOUDFLARE_D1_DATABASE_ID"
    }
  ],
  assets: {
    directory: "./",
    run_worker_first: ["/api/*"]
  }
};
