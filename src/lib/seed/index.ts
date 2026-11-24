import type { Vendor } from "../types";
import { ROLES } from "./roles";
import type { SeedCatalogue } from "./types";
import { AWS } from "./vendors/aws";
import { AZURE } from "./vendors/azure";
import { DATABRICKS } from "./vendors/databricks";
import { GCP } from "./vendors/gcp";
import { OTHERS } from "./vendors/others";
import { SNOWFLAKE } from "./vendors/snowflake";

/** `url` is the vendor's certification landing page. */
const VENDORS: Vendor[] = [
  { slug: "aws", name: "AWS", color: "#ff9900", url: "https://aws.amazon.com/certification/" },
  {
    slug: "azure",
    name: "Microsoft",
    color: "#2f7fe0",
    url: "https://learn.microsoft.com/en-us/credentials/browse/?credential_types=certification",
  },
  {
    slug: "gcp",
    name: "Google Cloud",
    color: "#fbbc04",
    url: "https://cloud.google.com/learn/certification",
  },
  {
    slug: "databricks",
    name: "Databricks",
    color: "#ff3621",
    url: "https://www.databricks.com/learn/certification",
  },
  {
    slug: "snowflake",
    name: "Snowflake",
    color: "#29b5e8",
    url: "https://learn.snowflake.com/en/certifications/",
  },
  {
    slug: "dbt",
    name: "dbt Labs",
    color: "#c084fc",
    url: "https://www.getdbt.com/dbt-certification",
  },
  {
    slug: "confluent",
    name: "Confluent",
    color: "#8b9cf7",
    url: "https://www.confluent.io/certification/",
  },
  {
    slug: "nvidia",
    name: "NVIDIA",
    color: "#76b900",
    url: "https://www.nvidia.com/en-us/learn/certification/",
  },
  {
    slug: "mongodb",
    name: "MongoDB",
    color: "#0d9488",
    url: "https://learn.mongodb.com/pages/certification-program",
  },
  {
    slug: "tableau",
    name: "Tableau",
    color: "#f472b6",
    url: "https://trailheadacademy.salesforce.com/products/tableau",
  },
];

/**
 * Increase with every change to the catalogue. A deployment loads its seed
 * only when this is higher than the version in the database, so an older
 * deployment that is still running never overwrites a newer catalogue.
 * seed.test.ts fails until SEED_HASH matches the new content, which makes a
 * forgotten bump impossible to merge.
 */
export const SEED_VERSION = 1;
export const SEED_HASH =
  "0d3cb06b0361f0c6216c989c38402fc920d9f2493eab5d951732155e7fc017c6";

/**
 * The catalogue. This is the source of truth: the database is brought in
 * line with it on startup (see applySeed). To add, change or retire a
 * certification, edit the vendor file, bump SEED_VERSION and deploy.
 */
export const SEED: SeedCatalogue = {
  vendors: VENDORS,
  roles: ROLES,
  certifications: [
    ...AWS,
    ...AZURE,
    ...GCP,
    ...DATABRICKS,
    ...SNOWFLAKE,
    ...OTHERS,
  ],
};
