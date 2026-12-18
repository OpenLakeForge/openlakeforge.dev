/**
 * Copy for the presentation page. It follows the Figma "Website → Presentation"
 * frame, whose text comes from the openlakeforge README. Keep the two in step:
 * a claim here must be true of the released platform.
 */

/**
 * The page's sections as a sounding line: each one ten metres deeper. The ids
 * are the <section> ids in src/components/landing/; keep them in step.
 */
export const sections = [
  { id: "surface", label: "Surface" },
  { id: "how-it-works", label: "How it works" },
  { id: "why", label: "Why OpenLakeForge" },
  { id: "everything-as-code", label: "Everything as code" },
  { id: "governed", label: "Governed and observed" },
  { id: "your-project", label: "Your project" },
  { id: "deploy-anywhere", label: "Sovereign by design" },
  { id: "good-fit", label: "Is it a good fit?" },
  { id: "get-started", label: "Get started" },
].map((s, i) => ({ ...s, depth: `${String(i * 10).padStart(2, "0")} m` }));

/** The latest release, shown in the announcement bar. */
export const release = { version: "0.8.0", note: "A stable release: your own K3s cluster, Scaleway and OVHcloud are supported, next to local." };

/** The README Quickstart. Phase 3 reads these from the synced README instead. */
export const installCommands = [
  { command: 'uv tool install "openlakeforge==0.8.0" --python 3.12', comment: "" },
  { command: "olf init", comment: "openlakeforge.yaml + lakehouse_code/" },
  { command: "olf infra deploy", comment: "kind cluster + the whole platform" },
];

/**
 * Every open-source tool the platform ships or drives, from the v0.8.0
 * component catalog (release/component-catalog.yaml). The logos are in
 * src/assets/logos/; their sources are in the comment above `targets`, plus:
 * polars, fluentbit, opensearch and prometheus from simple-icons 16.41.0
 * (CC0, brand colours); iceberg is the mark cropped from Apache's official
 * Iceberg-logo.svg; dex, helm, oauth2proxy, certmanager and seaweedfs come
 * from openlakeforge's docs/architecture/diagrams/src/overview/logos.json;
 * ossie has no published logo yet, so it is a neutral mark.
 */
export const components = [
  { key: "dlt", name: "dlt", file: "dlt.png" },
  { key: "polars", name: "Polars", file: "polars.svg" },
  { key: "floe", name: "Floe", file: "floe.png" },
  { key: "iceberg", name: "Iceberg", file: "iceberg.svg" },
  { key: "polaris", name: "Polaris", file: "polaris.png" },
  { key: "seaweedfs", name: "SeaweedFS", file: "seaweedfs.png" },
  { key: "trino", name: "Trino", file: "trino.svg" },
  { key: "dbt", name: "dbt", file: "dbt.png" },
  { key: "dagster", name: "Dagster", file: "dagster.svg" },
  { key: "openmetadata", name: "OpenMetadata", file: "openmetadata.svg" },
  { key: "ossie", name: "Ossie", file: "ossie.svg" },
  { key: "superset", name: "Superset", file: "superset.png" },
  { key: "opensearch", name: "OpenSearch", file: "opensearch.svg" },
  { key: "postgresql", name: "PostgreSQL", file: "postgresql.svg" },
  { key: "dex", name: "Dex", file: "dex.svg" },
  { key: "oauth2proxy", name: "OAuth2 Proxy", file: "oauth2proxy.svg" },
  { key: "traefik", name: "Traefik", file: "traefik.svg" },
  { key: "certmanager", name: "cert-manager", file: "certmanager.png" },
  { key: "fluentbit", name: "Fluent Bit", file: "fluentbit.svg" },
  { key: "prometheus", name: "Prometheus", file: "prometheus.svg" },
  { key: "k8s", name: "Kubernetes", file: "k8s.svg" },
  { key: "k3s", name: "K3s", file: "k3s.svg" },
  { key: "kind", name: "kind", file: "kind.png" },
  { key: "helm", name: "Helm", file: "helm.svg" },
  { key: "terraform", name: "Terraform", file: "terraform.svg" },
];

export const layers = [
  { tag: "bronze", label: "Bronze", tool: "dlt", text: "Files, APIs and databases land as raw files in object storage." },
  { tag: "silver", label: "Silver", tool: "Floe", text: "Technical contracts validate them into Iceberg tables." },
  { tag: "gold", label: "Gold", tool: "dbt-trino on Trino", text: "Business marts are modelled in SQL and run in the query engine." },
];

export const reasons = [
  { icon: "shield-check", title: "Yours end to end", text: "Your infrastructure, your data. No third-party service in the data path." },
  { icon: "users", title: "Run by one data team", text: "Assembled, pinned and tested. No platform team needed to start." },
  { icon: "blocks", title: "Start with the core", text: "Run the data path alone. Add governance and dashboards later." },
  { icon: "move", title: "Built to move", text: "The same project on your laptop, your cluster or your cloud." },
  { icon: "iceberg", title: "Apache Iceberg", text: "Open tables, independent of the engines that read them." },
  { icon: "package-check", title: "Infrastructure included", text: "Kubernetes, Terraform and Helm ship pinned with the platform." },
];

/** One row per layer: what it is and the files that hold it. */
export const codeLayers = [
  { name: "Infrastructure", file: "infra/ · openlakeforge.yaml" },
  { name: "Data pipeline", file: "bronze/ · silver/ · gold/" },
  { name: "Governance", file: "governance.yml · glossaries/ · semantic/" },
  { name: "Orchestration", file: "pipelines/dagster/ · alerts.yml" },
  { name: "Dashboards", file: "dashboards/superset/" },
  { name: "Delivery", file: "GitHub Actions · revisions" },
];

/** Illustrative agent session: real olf commands, ending in a reviewed pull request. */
export const agentSession: { kind: "you" | "cmd" | "note" | "ok" | "wait" | "gap"; text?: string; comment?: string }[] = [
  { kind: "you", text: "Add our daily orders export and a revenue-by-region mart." },
  { kind: "gap" },
  { kind: "note", text: "reads   openlakeforge.yaml, governance.yml" },
  { kind: "cmd", text: "olf source new webshop --resource orders" },
  { kind: "note", text: "writes  bronze/webshop/source.yaml" },
  { kind: "cmd", text: "olf product new shop/revenue_by_region \\\n    --input webshop/orders \\\n    --gold-table mart_revenue_by_region" },
  { kind: "note", text: "writes  silver/shop/contracts/orders.yml" },
  { kind: "note", text: "writes  gold/models/revenue_by_region/*.sql" },
  { kind: "note", text: "opens   pull request #42" },
  { kind: "gap" },
  { kind: "ok", text: "build-revision   sha256:3f9c…" },
  { kind: "ok", text: "deploy-stage dev · e2e passed" },
  { kind: "wait", text: "prod waits for your approval" },
];

/** The governance section: what a project declares, what a deploy publishes, what the platform observes. */
export const governance = {
  steps: [
    { eyebrow: "Declared", title: "In your repository", text: "Owners, glossary terms, Ossie metrics and freshness SLAs.", files: "governance.yml · glossaries/ · semantic/" },
    { eyebrow: "Published", title: "To OpenMetadata", text: "Every deploy publishes them, with their lineage.", files: "olf infra deploy" },
    { eyebrow: "Observed", title: "On the data", text: "Profiles, SLA compliance and run quality, with alerts.", files: "alerts.yml · Portal" },
  ],
  commands: [
    { command: 'olf glossary search "net revenue"', comment: "definition, owner, where it is used" },
    { command: "olf metric show net_revenue", comment: "SQL expression and guidance for agents" },
    { command: "olf product context sales_core", comment: "tables, join paths, metrics, owners" },
  ],
};

export const projectTree = [
  { line: "my-lakehouse/", comment: "" },
  { line: "├── openlakeforge.yaml", comment: "provider, stages" },
  { line: "└── lakehouse_code/", comment: "" },
  { line: "    ├── governance.yml", comment: "domains, products, owners" },
  { line: "    ├── glossaries/", comment: "business terms" },
  { line: "    ├── bronze/", comment: "dlt sources" },
  { line: "    ├── silver/", comment: "data contracts" },
  { line: "    ├── gold/", comment: "one dbt project" },
  { line: "    ├── semantic/", comment: "Ossie metrics" },
  { line: "    ├── pipelines/dagster/", comment: "jobs" },
  { line: "    ├── alerts.yml", comment: "alert policy" },
  { line: "    └── dashboards/superset/", comment: "" },
];

export const presets = [
  { name: "Slim", isDefault: true, includes: "Ingestion, validation, Iceberg, catalog, Trino, dbt and Dagster.", when: "The shortest path to a working lakehouse." },
  { name: "Full", isDefault: false, includes: "Slim + OpenMetadata governance, Superset dashboards and metrics history.", when: "You also want lineage, a published glossary and metrics, a catalog UI and dashboards." },
];

/**
 * The deployment targets, the hyperscalers last. The statuses are the
 * maintainers' (December 2026): on-prem and OVHcloud are supported although
 * the v0.8.0-beta.1 guides still called them previews. A change of status
 * updates `status` here, and `release.note` and `llmsSummary`
 * (src/lib/llms.ts) follow it.
 *
 * Logos in src/assets/logos/: kind.png from openlakeforge's
 * docs/architecture/diagrams/src/overview/logos.json (kubernetes-sigs/kind);
 * k3s, scaleway, azure and aws from devicon 2.18.0 (MIT, the *-original.svg
 * files); ovhcloud from simple-icons 16.41.0 (CC0) in its brand colour #123F6D.
 */
export const targets = [
  { name: "Local (kind)", logo: "kind.png", provider: "local", status: { label: "Supported", tone: "supported" }, guide: "/docs/guides/local-installation/" },
  { name: "K3s (on-prem)", logo: "k3s.svg", provider: "onprem", status: { label: "Supported", tone: "supported" }, guide: "/docs/guides/deploy-to-your-cluster/" },
  { name: "Scaleway", logo: "scaleway.svg", provider: "scaleway", status: { label: "Supported", tone: "supported" }, guide: "/docs/guides/cloud/deploy-to-scaleway/" },
  { name: "OVHcloud", logo: "ovhcloud.svg", provider: "ovhcloud", status: { label: "Supported", tone: "supported" }, guide: "/docs/guides/cloud/deploy-to-ovhcloud/" },
  { name: "Azure", logo: "azure.svg", provider: "azure", status: { label: "Preview", tone: "preview" }, guide: "/docs/guides/cloud/deploy-to-azure/" },
  { name: "AWS", logo: "aws.svg", provider: "aws", status: { label: "Preview", tone: "preview" }, guide: "/docs/guides/cloud/deploy-to-aws/" },
] as const;

export const fit = {
  yes: [
    "Teams whose data must stay in their own infrastructure or jurisdiction: sovereignty, residency or sector rules (public sector, health, finance)",
    "Organisations that want a European cloud (Scaleway, OVHcloud) or their own Kubernetes cluster rather than a US hyperscaler",
    "Data teams already on Kubernetes that want an open, predictable-cost alternative to a proprietary warehouse",
    "Consultancies and integrators deploying the same tested platform for several clients",
    "A small team that wants a working batch lakehouse without building the platform first",
  ],
  notYet: [
    "Streaming workloads: v1 is batch-first",
    "Teams that want a fully managed SaaS",
    "A small team with no Kubernetes and no residency constraint: a managed warehouse is simpler",
  ],
};
