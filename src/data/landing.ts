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
export const release = { version: "0.8.0-beta.1", note: "Scaleway is supported, next to local. Previews of OVHcloud and of your own on-prem K3s cluster." };

/** The README Quickstart. Phase 3 reads these from the synced README instead. */
export const installCommands = [
  { command: 'uv tool install "openlakeforge==0.8.0b1" --python 3.12', comment: "" },
  { command: "olf init", comment: "openlakeforge.yaml + lakehouse_code/" },
  { command: "olf infra deploy", comment: "kind cluster + the whole platform" },
];

export const components = [
  { key: "dlt", name: "dlt", file: "dlt.png" },
  { key: "floe", name: "Floe", file: "floe.png" },
  { key: "iceberg", name: "Iceberg", file: "iceberg.png" },
  { key: "polaris", name: "Polaris", file: "polaris.png" },
  { key: "dbt", name: "dbt", file: "dbt.png" },
  { key: "trino", name: "Trino", file: "trino.svg" },
  { key: "dagster", name: "Dagster", file: "dagster.svg" },
  { key: "openmetadata", name: "OpenMetadata", file: "openmetadata.svg" },
  { key: "superset", name: "Superset", file: "superset.png" },
  { key: "k8s", name: "Kubernetes", file: "k8s.svg" },
];

export const layers = [
  { tag: "bronze", label: "Bronze", tool: "dlt", text: "Files, APIs and databases land as raw files in object storage." },
  { tag: "silver", label: "Silver", tool: "Floe", text: "Technical contracts validate them into Iceberg tables." },
  { tag: "gold", label: "Gold", tool: "dbt-trino on Trino", text: "Business marts are modelled in SQL and run in the query engine." },
];

export const reasons = [
  { eyebrow: "Sovereign", title: "Yours end to end", text: "Your servers, a European cloud or your own cloud account: your storage, your catalog, your data. No third-party service in the data path. Apache-2.0." },
  { eyebrow: "Small teams", title: "Run by one data team", text: "Assembled, pinned and tested, so you don't need a platform engineer to start." },
  { eyebrow: "Modular", title: "Start with the core", text: "Run the core data path alone, add governance and dashboards when you need them." },
  { eyebrow: "Portable", title: "Built to move", text: "Local, your own K3s cluster, Scaleway, OVHcloud, AWS and Azure share the same platform contracts. Your project does not change; only the profile does." },
  { eyebrow: "Open format", title: "Apache Iceberg", text: "Storage stays independent from the engines that read it." },
  { eyebrow: "Batteries included", title: "Infrastructure included", text: "Kubernetes, Terraform and Helm ship with the platform, pinned and tested." },
];

export const codeLayers = [
  { name: "Infrastructure", what: "Terraform + Helm, pinned in the release", file: "infra/ · component-catalog.yaml" },
  { name: "Platform", what: "Provider, stages, preset, identity", file: "openlakeforge.yaml" },
  { name: "Data products", what: "Domains, products, owners, SLAs, sources", file: "governance.yml · source.yaml" },
  { name: "Semantics", what: "Glossary terms and Ossie metrics", file: "glossaries/ · semantic/" },
  { name: "Bronze → Silver", what: "Ingestion and technical contracts", file: "bronze/ · silver/" },
  { name: "Gold", what: "Business marts in SQL", file: "gold/ (dbt)" },
  { name: "Orchestration", what: "One job per product, alerts on failures and SLAs", file: "pipelines/dagster/ · alerts.yml" },
  { name: "Dashboards", what: "Reports over Gold", file: "dashboards/superset/" },
  { name: "Delivery", what: "Build once, promote DEV → PROD", file: "GitHub Actions · revisions" },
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
    {
      eyebrow: "Declared",
      title: "In your repository",
      text: "Owners, experts, tier and classification per domain and product, a glossary of business terms, metrics as Apache Ossie semantic models, and freshness SLAs. olf check contracts validates them offline.",
      files: "governance.yml · glossaries/ · semantic/",
    },
    {
      eyebrow: "Published",
      title: "To OpenMetadata",
      text: "A deploy writes owners, tags, glossary terms linked to columns, and metrics with their lineage. It changes only the fields it owns, keeps edits made in OpenMetadata, and writes nothing on a repeat deploy.",
      files: "olf infra deploy",
    },
    {
      eyebrow: "Observed",
      title: "On the data",
      text: "Profile statistics, filtered by each product's classification, and SLA compliance across product dependencies. A breached SLA opens an alert that names its cause.",
      files: "alerts.yml · Portal",
    },
  ],
  commands: [
    { command: 'olf glossary search "net revenue"', comment: "definition, owner, the columns and metrics that use it" },
    { command: "olf metric show net_revenue", comment: "SQL expression, guidance for agents, glossary terms" },
    { command: "olf product context sales_core", comment: "tables, keys, join paths, metrics and owners" },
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
 * What stays yours wherever the platform runs, from the synced release's
 * deploy guides and its changelog. Each line must hold on the targets it names.
 */
export const sovereignty = [
  {
    title: "Your data and its catalog",
    text: "Iceberg tables in your buckets, Polaris, PostgreSQL and Trino in your cluster (Glue and RDS in your account on AWS). No OpenLakeForge service, account or control plane sits in between.",
  },
  {
    title: "Your state and your images",
    text: "Terraform state in a versioned bucket of your Object Storage on Scaleway and OVHcloud, or a Secret in your own cluster on-prem. The project image comes from a registry you name.",
  },
  {
    title: "Your way out",
    text: "Apache-2.0 code, open Iceberg tables any engine can read, and on your own cluster olf infra destroy removes only what OpenLakeForge created.",
  },
];

/**
 * Each target's maturity, as the synced release's guides state it, grouped by
 * whose infrastructure it runs on. A release that changes a provider's status
 * updates its `status` here; `fit.notYet` and the section's lede follow it.
 */
export const targetGroups = [
  {
    label: "Your own infrastructure",
    targets: [
      {
        eyebrow: "Local",
        title: "kind on Docker",
        text: "The whole platform on your machine. Plain HTTP on *.olf.localhost, no certificates.",
        provider: "local",
        status: { label: "Supported · beta", tone: "supported" },
        guide: "/docs/guides/local-installation/",
      },
      {
        eyebrow: "On-prem",
        title: "Your K3s cluster",
        text: "Namespaces of its own on a cluster you run: Pod Security restricted, your StorageClass and registry, SeaweedFS or your S3 store. Tested on a K3s lab; no high availability yet.",
        provider: "onprem",
        status: { label: "Preview · K3s lab", tone: "preview" },
        guide: "/docs/guides/deploy-to-your-cluster/",
      },
    ],
  },
  {
    label: "A European cloud",
    targets: [
      {
        eyebrow: "Scaleway",
        title: "Kapsule and Object Storage",
        text: "The in-cluster platform with ACME TLS, GitHub sign-in and default-deny network policies. Deploy, end-to-end suite and destroy pass with Slim on DEV.",
        provider: "scaleway",
        status: { label: "Supported · beta", tone: "supported" },
        guide: "/docs/guides/cloud/deploy-to-scaleway/",
      },
      {
        eyebrow: "OVHcloud",
        title: "Managed Kubernetes and Object Storage",
        text: "The same in-cluster platform on MKS. Live deploys pass in GRA11; analytics, governance and sign-in drills have not run on it yet.",
        provider: "ovhcloud",
        status: { label: "Preview · live in GRA11", tone: "preview" },
        guide: "/docs/guides/cloud/deploy-to-ovhcloud/",
      },
    ],
  },
  {
    label: "Your hyperscaler account",
    targets: [
      {
        eyebrow: "AWS",
        title: "EKS, S3, RDS, Glue",
        text: "A subset of the platform modules on managed services. Passes the end-to-end suite in a test account; not production-hardened.",
        provider: "aws",
        status: { label: "Preview · test accounts", tone: "preview" },
        guide: "/docs/guides/cloud/deploy-to-aws/",
      },
      {
        eyebrow: "Azure",
        title: "AKS and ACR",
        text: "A subset of the platform modules on Azure Kubernetes Service. Checked with terraform validate and plan, not yet deployed live.",
        provider: "azure",
        status: { label: "Preview · plan only", tone: "experimental" },
        guide: "/docs/guides/cloud/deploy-to-azure/",
      },
    ],
  },
] as const;

/** What a first local deploy needs, from the installation guide's Hardware section. Disk stays in the guide: its 100 GB is Full with two stages, mostly image copies, not the Slim Quickstart. */
export const requirements = {
  summary: "Docker with 4 CPUs and 16 GB of memory",
  firstDeploy: "the first deploy takes several minutes while images download",
  href: "/docs/guides/local-installation/#hardware",
};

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
    "Production-critical use: the project is in beta, and its promise covers local and Scaleway only",
    "On-prem high availability: your own cluster is a preview, tested on a K3s lab",
  ],
};
