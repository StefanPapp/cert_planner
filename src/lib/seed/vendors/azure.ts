import type { SeedCertification } from "../types";

export const AZURE: SeedCertification[] = [
  {
    "slug": "azure-data-fundamentals",
    "name": "Microsoft Certified: Azure Data Fundamentals",
    "code": "DP-900",
    "vendor": "azure",
    "level": "Foundational",
    "primaryRole": "fundamentals",
    "roles": [
      "fundamentals"
    ],
    "description": "Validates knowledge of core data concepts, relational and non-relational data, and analytics workloads on Microsoft Azure data services.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/azure-data-fundamentals/",
    "priceUsd": "99.00",
    "durationMinutes": 45,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Fundamentals certifications do not expire.",
    "prerequisites": [],
    "resources": [
      {
        "title": "Exam DP-900 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-900",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Introduction to Microsoft Azure Data core data concepts",
        "url": "https://learn.microsoft.com/en-us/training/paths/azure-data-fundamentals-explore-core-data-concepts/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course DP-900T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/dp-900t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam DP-900 practice assessment",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-data-fundamentals/practice/assessment?assessment-type=practice&assessmentId=24&practice-assessment-type=certification",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-ai-fundamentals",
    "name": "Microsoft Certified: Azure AI Fundamentals",
    "code": "AI-901",
    "vendor": "azure",
    "level": "Foundational",
    "primaryRole": "fundamentals",
    "roles": [
      "fundamentals",
      "ai-engineering"
    ],
    "description": "Validates conceptual knowledge of AI workloads and the foundational skills to implement AI solutions with Microsoft Foundry on Azure.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/",
    "priceUsd": "99.00",
    "durationMinutes": 45,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Exam AI-901 replaced AI-900, which retired on 2026-06-30. Fundamentals certifications do not expire. Duration is the standard 45 minutes for Microsoft fundamentals exams; the certification page does not state it.",
    "prerequisites": [],
    "resources": [
      {
        "title": "Exam AI-901 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-901",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Get started with AI applications and agents on Azure",
        "url": "https://learn.microsoft.com/en-us/training/paths/get-started-ai-apps-agents/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course AI-901T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/ai-901t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam AI-901 practice assessment",
        "url": "https://aka.ms/AI901-PA",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-fabric-data-engineer",
    "name": "Microsoft Certified: Fabric Data Engineer Associate",
    "code": "DP-700",
    "vendor": "azure",
    "level": "Associate",
    "primaryRole": "data-engineering",
    "roles": [
      "data-engineering"
    ],
    "description": "Validates the ability to ingest and transform data, and to implement, secure, monitor and optimize analytics solutions in Microsoft Fabric using SQL, PySpark and KQL.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/fabric-data-engineer-associate/",
    "priceUsd": "165.00",
    "durationMinutes": 100,
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Renewed free of charge every 12 months through an online assessment on Microsoft Learn.",
    "prerequisites": [
      {
        "requires": "azure-data-fundamentals",
        "kind": "recommended"
      }
    ],
    "resources": [
      {
        "title": "Exam DP-700 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-700",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Ingest data with Microsoft Fabric",
        "url": "https://learn.microsoft.com/en-us/training/paths/ingest-data-with-microsoft-fabric/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course DP-700T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/dp-700t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam DP-700 practice assessment",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/fabric-data-engineer-associate/practice/assessment?assessment-type=practice&assessmentId=1704375541&practice-assessment-type=certification",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-fabric-analytics-engineer",
    "name": "Microsoft Certified: Fabric Analytics Engineer Associate",
    "code": "DP-600",
    "vendor": "azure",
    "level": "Associate",
    "primaryRole": "data-analytics",
    "roles": [
      "data-analytics",
      "data-engineering"
    ],
    "description": "Validates the ability to design, create and manage analytics assets in Microsoft Fabric, such as semantic models, warehouses and lakehouses, using SQL, KQL and DAX.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/fabric-analytics-engineer-associate/",
    "priceUsd": "165.00",
    "durationMinutes": 100,
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Renewed free of charge every 12 months through an online assessment on Microsoft Learn.",
    "prerequisites": [
      {
        "requires": "azure-data-fundamentals",
        "kind": "recommended"
      }
    ],
    "resources": [
      {
        "title": "Exam DP-600 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-600",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Explore analytics data stores in Microsoft Fabric",
        "url": "https://learn.microsoft.com/en-us/training/paths/explore-analytics-data-stores/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course DP-600T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/dp-600t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam DP-600 practice assessment",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/fabric-analytics-engineer-associate/practice/assessment?assessment-type=practice&assessmentId=90&practice-assessment-type=certification",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-databricks-data-engineer",
    "name": "Microsoft Certified: Azure Databricks Data Engineer Associate",
    "code": "DP-750",
    "vendor": "azure",
    "level": "Associate",
    "primaryRole": "data-engineering",
    "roles": [
      "data-engineering"
    ],
    "description": "Validates the ability to configure an Azure Databricks environment, govern Unity Catalog objects, prepare and process data, and deploy and maintain data pipelines using SQL and Python.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/implementing-data-engineering-solutions-using-azure-databricks/",
    "priceUsd": "165.00",
    "durationMinutes": 120,
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Renewed free of charge every 12 months through an online assessment on Microsoft Learn.",
    "prerequisites": [
      {
        "requires": "azure-data-fundamentals",
        "kind": "recommended"
      }
    ],
    "resources": [
      {
        "title": "Exam DP-750 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-750",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Set up and configure an Azure Databricks environment",
        "url": "https://learn.microsoft.com/en-us/training/paths/azure-databricks-data-engineer-set-up-configure-environment/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course DP-750T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/dp-750t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam DP-750 practice assessment",
        "url": "https://aka.ms/DP750-PA",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-power-bi-data-analyst",
    "name": "Microsoft Certified: Power BI Data Analyst Associate",
    "code": "PL-300",
    "vendor": "azure",
    "level": "Associate",
    "primaryRole": "data-analytics",
    "roles": [
      "data-analytics"
    ],
    "description": "Validates the ability to prepare, model, visualize and analyze data with Power BI, and to manage and secure Power BI assets, using Power Query and DAX.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/data-analyst-associate/",
    "priceUsd": "165.00",
    "durationMinutes": 100,
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Renewed free of charge every 12 months through an online assessment on Microsoft Learn.",
    "prerequisites": [
      {
        "requires": "azure-data-fundamentals",
        "kind": "recommended"
      }
    ],
    "resources": [
      {
        "title": "Exam PL-300 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Prepare data for analysis with Power BI",
        "url": "https://learn.microsoft.com/en-us/training/paths/prepare-data-power-bi/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course PL-300T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/pl-300t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam PL-300 practice assessment",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/data-analyst-associate/practice/assessment?assessment-type=practice&assessmentId=48&practice-assessment-type=certification",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-database-administrator",
    "name": "Microsoft Certified: Azure Database Administrator Associate",
    "code": "DP-300",
    "vendor": "azure",
    "level": "Associate",
    "primaryRole": "database-administration",
    "roles": [
      "database-administration"
    ],
    "description": "Validates the ability to administer cloud and hybrid data platform solutions built on Azure SQL services and SQL Server, covering security, performance, automation, and high availability and disaster recovery.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/azure-database-administrator-associate/",
    "priceUsd": "165.00",
    "durationMinutes": 100,
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Renewed free of charge every 12 months through an online assessment on Microsoft Learn.",
    "prerequisites": [
      {
        "requires": "azure-data-fundamentals",
        "kind": "recommended"
      }
    ],
    "resources": [
      {
        "title": "Exam DP-300 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-300",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Plan and implement data platform resources",
        "url": "https://learn.microsoft.com/en-us/training/paths/plan-implement-data-platform-resources/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course DP-300T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/dp-300t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam DP-300 practice assessment",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-database-administrator-associate/practice/assessment?assessment-type=practice&assessmentId=58&practice-assessment-type=certification",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-ai-apps-and-agents-developer",
    "name": "Microsoft Certified: Azure AI Apps and Agents Developer Associate",
    "code": "AI-103",
    "vendor": "azure",
    "level": "Associate",
    "primaryRole": "ai-engineering",
    "roles": [
      "ai-engineering"
    ],
    "description": "Validates the ability to build, manage and deploy generative AI, agentic, computer vision, text analysis and information extraction solutions with Microsoft Foundry using Python.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/",
    "priceUsd": "165.00",
    "durationMinutes": 120,
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Successor to Azure AI Engineer Associate (AI-102), which retired on 2026-06-30. Role-based certifications expire after 12 months unless renewed; the page does not yet show a renewal assessment.",
    "prerequisites": [
      {
        "requires": "azure-ai-fundamentals",
        "kind": "recommended"
      }
    ],
    "resources": [
      {
        "title": "Exam AI-103 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-103",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Develop generative AI apps in Azure",
        "url": "https://learn.microsoft.com/en-us/training/paths/develop-generative-ai-apps/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course AI-103T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/ai-103t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam AI-103 practice assessment",
        "url": "https://aka.ms/AI103-PA",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-machine-learning-operations-engineer",
    "name": "Microsoft Certified: Machine Learning Operations Engineer Associate",
    "code": "AI-300",
    "vendor": "azure",
    "level": "Associate",
    "primaryRole": "ml-engineering",
    "roles": [
      "ml-engineering",
      "ai-engineering",
      "data-science"
    ],
    "description": "Validates the ability to design and implement MLOps infrastructure with Azure Machine Learning and GenAIOps infrastructure with Microsoft Foundry, including model lifecycle, evaluation, observability and optimization.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/operationalizing-machine-learning-and-generative-ai-solutions/",
    "priceUsd": "165.00",
    "durationMinutes": 120,
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Closest current replacement for Azure Data Scientist Associate (DP-100), which retired on 2026-06-01. Renewed free of charge every 12 months through an online assessment on Microsoft Learn.",
    "prerequisites": [
      {
        "requires": "azure-ai-fundamentals",
        "kind": "recommended"
      }
    ],
    "resources": [
      {
        "title": "Exam AI-300 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-300",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Operationalize machine learning models (MLOps)",
        "url": "https://learn.microsoft.com/en-us/training/paths/build-first-machine-operations-workflow/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course AI-300T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/ai-300t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam AI-300 practice assessment",
        "url": "https://aka.ms/AI300-PA",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-multi-agent-ai-solutions-expert",
    "name": "Microsoft Certified: Multi-Agent AI Solutions Expert",
    "code": "AI-500",
    "vendor": "azure",
    "level": "Professional",
    "primaryRole": "ai-engineering",
    "roles": [
      "ai-engineering"
    ],
    "description": "Validates expert-level ability to architect, develop, evaluate, secure and deploy production-ready multi-agent AI systems on Azure with Microsoft Foundry.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/multi-agent-ai-solutions-expert/",
    "priceUsd": "165.00",
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Requires the Azure AI Apps and Agents Developer Associate certification. Exam currently offered in English only; exam duration and practice assessment are not yet published. Role-based certifications expire after 12 months unless renewed.",
    "prerequisites": [
      {
        "requires": "azure-ai-apps-and-agents-developer",
        "kind": "required"
      }
    ],
    "resources": [
      {
        "title": "Exam AI-500 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-500",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Architect production-grade multi-agent AI solutions in Azure",
        "url": "https://learn.microsoft.com/en-us/training/paths/aaai-1-architect-production-grade-multi-agent-ai-solutions/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course AI-500T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/ai-500t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-ai-agent-builder",
    "name": "Microsoft Certified: AI Agent Builder Associate",
    "code": "AB-620",
    "vendor": "azure",
    "level": "Associate",
    "primaryRole": "ai-engineering",
    "roles": [
      "ai-engineering"
    ],
    "description": "Validates the ability to build, extend and integrate custom enterprise agents in Microsoft Copilot Studio, including multi-agent solutions and integration with Microsoft Foundry, MCP servers, connectors and APIs.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/ai-agent-builder-associate/",
    "priceUsd": "165.00",
    "durationMinutes": 120,
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Low-code agent building in Copilot Studio rather than Azure code-first development. English exam is being updated on 2026-12-18. Role-based certifications expire after 12 months unless renewed; the page does not yet show a renewal assessment.",
    "prerequisites": [],
    "resources": [
      {
        "title": "Exam AB-620 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ab-620",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Design and configure agents in Microsoft Copilot Studio",
        "url": "https://learn.microsoft.com/en-us/training/paths/design-configure-agents-github-copilot-copilot-studio/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course AB-620T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/ab-620t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam AB-620 practice assessment",
        "url": "https://aka.ms/AB620-PA",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-agentic-ai-business-solutions-architect",
    "name": "Microsoft Certified: Agentic AI Business Solutions Architect Expert",
    "code": "AB-100",
    "vendor": "azure",
    "level": "Professional",
    "primaryRole": "ai-engineering",
    "roles": [
      "ai-engineering",
      "data-architecture"
    ],
    "description": "Validates the ability to architect agentic, AI-driven business solutions across Microsoft Foundry, Copilot Studio, Dynamics 365 and Power Platform, including multi-agent orchestration, security, governance and ROI analysis.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/agentic-ai-business-solutions-architect/",
    "priceUsd": "165.00",
    "validityMonths": 12,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Requires one prerequisite Associate certification. Besides the three listed here, Microsoft also accepts several Dynamics 365 and Power Platform Associate certifications (MB-330, PL-400, MB-230, MB-310, MB-500, MB-800, MB-820, AB-210, AB-410, AB-250). Exam duration is not published on the certification page. Role-based certifications expire after 12 months unless renewed.",
    "prerequisites": [
      {
        "requires": "azure-ai-apps-and-agents-developer",
        "kind": "required",
        "altGroup": 1
      },
      {
        "requires": "azure-machine-learning-operations-engineer",
        "kind": "required",
        "altGroup": 1
      },
      {
        "requires": "azure-ai-agent-builder",
        "kind": "required",
        "altGroup": 1
      }
    ],
    "resources": [
      {
        "title": "Exam AB-100 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ab-100",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Architect AI solutions for business productivity",
        "url": "https://learn.microsoft.com/en-us/training/paths/architect-agentic-ai-business-solutions/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course AB-100T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/ab-100t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam AB-100 practice assessment",
        "url": "https://aka.ms/AB100-PA",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-ai-transformation-leader",
    "name": "Microsoft Certified: AI Transformation Leader",
    "code": "AB-731",
    "vendor": "azure",
    "level": "Foundational",
    "primaryRole": "fundamentals",
    "roles": [
      "fundamentals"
    ],
    "description": "Validates AI fluency for business decision-makers: identifying the business value of generative AI, Microsoft AI apps and services, and an implementation and adoption strategy. No coding required.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/ai-transformation-leader/",
    "priceUsd": "99.00",
    "durationMinutes": 45,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "Business-oriented AI literacy certification, not a technical Azure certification. Microsoft does not publish an expiry for it.",
    "prerequisites": [],
    "resources": [
      {
        "title": "Exam AB-731 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ab-731",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Explore the business value of generative AI solutions",
        "url": "https://learn.microsoft.com/en-us/training/paths/explore-business-value-generative-ai-solutions/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course AB-731T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/ab-731t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam AB-731 practice assessment",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/ai-transformation-leader/practice/assessment?assessment-type=practice&assessmentId=13027212&practice-assessment-type=certification",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  },
  {
    "slug": "azure-ai-business-professional",
    "name": "Microsoft Certified: AI Business Professional",
    "code": "AB-730",
    "vendor": "azure",
    "level": "Foundational",
    "primaryRole": "fundamentals",
    "roles": [
      "fundamentals"
    ],
    "description": "Validates the ability to use generative AI productivity tools, chiefly Microsoft 365 Copilot and prebuilt agents, with sound prompting to improve everyday business work. No coding required.",
    "examUrl": "https://learn.microsoft.com/en-us/credentials/certifications/ai-business-professional/",
    "priceUsd": "99.00",
    "durationMinutes": 45,
    "status": "Active",
    "lastVerified": "2026-11-24",
    "notes": "End-user AI literacy centred on Microsoft 365 Copilot, not a technical Azure certification. Microsoft does not publish an expiry for it.",
    "prerequisites": [],
    "resources": [
      {
        "title": "Exam AB-730 study guide",
        "url": "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ab-730",
        "kind": "exam guide",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Build foundational generative AI skills",
        "url": "https://learn.microsoft.com/en-us/training/paths/explore-microsoft-365-copilot-business-chat/",
        "kind": "learning path",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Course AB-730T00: self-paced and instructor-led training",
        "url": "https://learn.microsoft.com/en-us/training/courses/ab-730t00",
        "kind": "course",
        "provider": "Microsoft",
        "official": true,
        "free": true
      },
      {
        "title": "Exam AB-730 practice assessment",
        "url": "https://aka.ms/AB730-PA",
        "kind": "practice exam",
        "provider": "Microsoft",
        "official": true,
        "free": true
      }
    ]
  }
];
