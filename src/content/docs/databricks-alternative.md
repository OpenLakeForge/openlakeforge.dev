---
title: Open-source Databricks alternative on Scaleway and OVHcloud
description: Databricks runs on AWS, Azure and Google Cloud only. What an open-source lakehouse on Scaleway or OVHcloud replaces, what it does not, what it costs, and how OpenLakeForge compares with Stackable, OKDP and Ilum.
---

Databricks runs on AWS, Microsoft Azure and Google Cloud, [and on no other
cloud](https://docs.databricks.com/aws/en/resources/supported-regions). To
build a lakehouse on Scaleway or OVHcloud, you run an open-source platform there
yourself.

**OpenLakeForge is one of them.** It deploys ingestion, Apache Iceberg tables, a
SQL engine and orchestration on Scaleway, OVHcloud or your own servers, with
governance and dashboards as an option. It is free under the Apache 2.0
licence. It is also in **beta**, built for batch data, and not recommended for
production-critical use yet.

We maintain OpenLakeForge, so read this page with that in mind. What it says
about other products comes from their own pages, read on 28 December 2026.

## Is it a fit for you?

| OpenLakeForge fits if | Look elsewhere if |
| --- | --- |
| Your data must stay on a European provider or on your own servers | EU regions of a US cloud are enough: Databricks has them |
| You load and transform data in batches, mostly in SQL | You need streaming, Spark or machine learning |
| Your team is comfortable running Kubernetes | You want a managed service with nobody on call |
| You can work with a beta and its limits | The platform is critical to production, or needs a vendor SLA |

## What replaces what

| In Databricks | In OpenLakeForge | What changes |
| --- | --- | --- |
| Delta Lake tables | [Apache Iceberg](/docs/architecture/overview/) tables | Open tables in your own object storage. Databricks [reads and writes Iceberg too](https://docs.databricks.com/aws/en/iceberg/) |
| SQL warehouse | Trino | You choose the size. It does not scale to zero |
| Lakeflow Connect | dlt | Connectors are Python code in your repository |
| Data quality expectations | [Floe](/floe/) contracts | Rows that break the contract go to quarantine, with the reason |
| SQL and Python transformations | dbt on Trino | SQL models only |
| Lakeflow Jobs | Dagster | One job per data product |
| Unity Catalog | Apache Polaris, plus OpenMetadata in the Full preset | Access is set [by role, stage and layer](/docs/reference/roles-and-permissions/) |
| Dashboards | Superset, in the Full preset | Dashboards are [files in your repository](/docs/guides/dashboards-as-code/) |
| Notebooks, Spark, MLflow, streaming | Nothing | Not part of the platform |

## What it costs

There is no licence fee. You pay the cloud provider, and you spend your own time
running the platform.

| Smallest cloud deployment | Scaleway | OVHcloud |
| --- | --- | --- |
| Nodes | 2 × DEV1-XL, about €95 a month | 2 × b3-16, about €149 a month |
| Kubernetes control plane | Free | Free, without an SLA |
| Load balancer, if you publish the services | About €17 a month, plus its IP | About €6 a month |
| Object storage | About €0.016 per GB a month | About €0.007 per GB a month |

These are list prices read on 11 December 2026 for Scaleway and 10 December 2026
for OVHcloud (excluding VAT), for nodes running all month. Scaleway has announced
price changes for 1 January 2027. The larger sizes and the other costs are in the
[Scaleway](/docs/guides/cloud/deploy-to-scaleway/#limitations-and-costs) and
[OVHcloud](/docs/guides/cloud/deploy-to-ovhcloud/#limitations-and-costs) guides.

## How it compares with other platforms

| | OpenLakeForge | Stackable | OKDP | Ilum |
| --- | --- | --- | --- | --- |
| Licence | Apache 2.0 | [OSL 3.0 for its operators, Apache 2.0 for the data tools](https://stackable.tech/en/plans/) | [Apache 2.0](https://github.com/OKDP/OKDP) | [Not open source](https://ilum.cloud/license/): free Community edition |
| Approach | One preconfigured batch pipeline | Modular operators you combine | A catalogue of tools with an optional control plane | A Spark platform with add-on modules |
| Main tools | dlt, Floe, Iceberg, Polaris, Trino, dbt, Dagster | [Trino, Spark, Airflow, Kafka, NiFi, Superset](https://docs.stackable.tech/home/stable/) | [Spark, Trino, Hive Metastore, Airflow, Superset, JupyterHub](https://github.com/OKDP/OKDP) | [Spark, Trino, Airflow, Superset, Jupyter](https://ilum.cloud/docs/) |
| Streaming | No | Yes, with Kafka | Not listed | [Yes, with Kafka](https://ilum.cloud/docs/) |
| Scaleway and OVHcloud | [Both supported](/docs/reference/deployment-profile/), created by the CLI | [OVHcloud listed, not officially tested](https://docs.stackable.tech/home/stable/kubernetes/) | Not named in its README | Not named in the pages we read |
| Paid support | None | [Subscriptions, and a managed lakehouse from €449 a month](https://stackable.tech/en/plans/) | None listed in its README | [Enterprise, from $40,000 a year](https://ilum.cloud/pricing/) |
| Who is behind it | An independent open-source project | A German company | [TOSIT](https://tosit.fr), started by the French tax authority (DGFiP), Orange and others | A US company |

**Choose Stackable** if you need streaming, Spark or a support contract. It is
the more established option, and it has a managed version.

**Look at OKDP** if you want Spark and notebooks, and a project backed by large
French organisations.

**Choose OpenLakeForge** if you want a batch lakehouse that is already wired
together, and that one command deploys on Scaleway or OVHcloud.

There are newer projects too, such as
[stardelt](https://github.com/stardelt/stardelt), which is in alpha.

## What to know before you start

- **It has been tested on both clouds, but not equally.** On OVHcloud, the Full
  preset ran with DEV and PROD side by side, and was backed up, destroyed and
  restored. On Scaleway, the tests cover the Slim preset with DEV only, so
  governance and dashboards are not validated there yet.
- **There is no high availability promise** during the beta.
- **It relies on GitHub.** Sign-in for published services and the CI/CD workflows
  use GitHub, a US company. Your data does not pass through it, but your code
  does. The container registry is your choice.
- **Hosting in Europe is not compliance by itself.** Where your backups, logs,
  source systems and administrators are matters too.

## Try it

Start on your own machine. It is free. You need Docker with 4 CPUs, 16 GB of memory
and about 35 GB of disk, plus [uv](https://docs.astral.sh/uv/):

```bash
uv tool install "openlakeforge==0.8.0" --python 3.12
mkdir my-lakehouse && cd my-lakehouse
olf init
olf infra deploy
```

The same project then runs in the cloud. You change the provider in
`openlakeforge.yaml`, not your pipelines:

```yaml
spec:
  provider:
    type: scaleway   # or ovhcloud
    region: nl-ams   # or GRA11
```

A cloud deployment also needs credentials and a container registry. Follow
[Deploy to Scaleway](/docs/guides/cloud/deploy-to-scaleway/) or
[Deploy to OVHcloud](/docs/guides/cloud/deploy-to-ovhcloud/). It creates billable
resources until you run `olf infra destroy`.

## Questions

### Can I run Databricks on Scaleway or OVHcloud?

No. Databricks workspaces run on AWS, Azure and Google Cloud. All three have
regions in the EU, so Databricks can keep data in Europe, but on a US provider.

### Is OpenLakeForge a full replacement for Databricks?

No. It covers batch ingestion, tables, SQL, orchestration, governance and
dashboards. It has no notebooks, Spark, streaming or machine learning, and nobody
runs it for you.

### Can I use it in production?

Not for anything critical yet. It is in beta: good for an evaluation, a pilot or
an internal platform that can tolerate some downtime.

### Can I leave later?

Your Silver and Gold data are Apache Iceberg tables in your own object storage,
so any engine that reads Iceberg can read them. Your transformations are dbt
models written for Trino's SQL.

### Can I move from Databricks automatically?

No, there is no migration tool. You would reload or convert the tables to Iceberg
and adapt your SQL from Spark to Trino. Notebooks and PySpark jobs need a rewrite.

<small>Databricks is a trademark of Databricks, Inc. OpenLakeForge is not affiliated
with Databricks or any other company on this page. Something out of date?
[Open an issue](https://github.com/OpenLakeForge/openlakeforge.dev/issues).</small>
