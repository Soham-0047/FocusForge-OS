/**
 * Constants for keyword extraction and text analysis
 */

// Common English stopwords for TF-IDF filtering
export const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are',
  'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but',
  'by', 'can', 'cannot', 'could', 'did', 'do', 'does', 'doing', 'don', 'down', 'during',
  'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her',
  'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is',
  'it', 'its', 'itself', 'just', 'me', 'might', 'more', 'most', 'must', 'my', 'myself',
  'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours',
  'ourselves', 'out', 'over', 'own', 's', 'same', 'she', 'should', 'so', 'some', 'such',
  't', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there',
  'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very',
  'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why',
  'will', 'with', 'would', 'you', 'your', 'yours', 'yourself', 'yourselves',
]);

// Comprehensive technical skills database
export const TECH_SKILLS = [
  // Programming Languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Ruby', 'PHP', 'Swift',
  'Kotlin', 'Go', 'Rust', 'Scala', 'R', 'MATLAB', 'SQL', 'HTML', 'CSS',
  
  // Frontend Frameworks/Libraries
  'React', 'React.js', 'Angular', 'Vue', 'Vue.js', 'Svelte', 'Next.js', 'Nuxt',
  'Gatsby', 'Ember', 'Backbone', 'jQuery', 'Bootstrap', 'Tailwind', 'Material-UI',
  'Chakra UI', 'Ant Design',
  
  // Backend Frameworks
  'Node.js', 'Express', 'Django', 'Flask', 'FastAPI', 'Ruby on Rails', 'Spring Boot',
  'Laravel', 'ASP.NET', 'NestJS', 'Koa', 'Hapi',
  
  // Databases
  'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Elasticsearch', 'Cassandra',
  'DynamoDB', 'Firebase', 'Supabase', 'Oracle', 'SQL Server', 'MariaDB',
  'Neo4j', 'CouchDB', 'SQLite',
  
  // Cloud Platforms
  'AWS', 'Azure', 'Google Cloud', 'GCP', 'Heroku', 'DigitalOcean', 'Vercel',
  'Netlify', 'Cloudflare', 'Linode', 'IBM Cloud',
  
  // DevOps & Tools
  'Docker', 'Kubernetes', 'Jenkins', 'GitLab CI', 'GitHub Actions', 'CircleCI',
  'Travis CI', 'Terraform', 'Ansible', 'Chef', 'Puppet', 'Vagrant',
  
  // Version Control
  'Git', 'GitHub', 'GitLab', 'Bitbucket', 'SVN', 'Mercurial',
  
  // Testing
  'Jest', 'Mocha', 'Chai', 'Cypress', 'Selenium', 'Playwright', 'Puppeteer',
  'JUnit', 'PyTest', 'RSpec', 'PHPUnit',
  
  // Mobile Development
  'React Native', 'Flutter', 'Ionic', 'Xamarin', 'SwiftUI', 'Android Studio',
  
  // Data Science & ML
  'TensorFlow', 'PyTorch', 'Scikit-learn', 'Pandas', 'NumPy', 'Keras',
  'OpenCV', 'NLTK', 'SpaCy', 'Hugging Face',
  
  // Web Servers
  'Nginx', 'Apache', 'IIS', 'Tomcat',
  
  // APIs & Protocols
  'REST', 'GraphQL', 'gRPC', 'WebSocket', 'SOAP', 'OAuth', 'JWT',
  
  // Build Tools
  'Webpack', 'Vite', 'Rollup', 'Parcel', 'Gulp', 'Grunt', 'Babel', 'ESLint',
  
  // CMS & E-commerce
  'WordPress', 'Drupal', 'Joomla', 'Shopify', 'Magento', 'WooCommerce',
  'Contentful', 'Strapi', 'Sanity',
  
  // Analytics & Monitoring
  'Google Analytics', 'Mixpanel', 'Amplitude', 'Sentry', 'New Relic',
  'Datadog', 'Grafana', 'Prometheus',
  
  // Design Tools
  'Figma', 'Sketch', 'Adobe XD', 'InVision', 'Zeplin', 'Framer',
  
  // Methodologies
  'Agile', 'Scrum', 'Kanban', 'Waterfall', 'TDD', 'BDD', 'CI/CD', 'DevOps',
  'Microservices', 'Serverless', 'JAMstack',
];

// Soft skills database
export const SOFT_SKILLS = [
  // Communication
  'Communication', 'Verbal communication', 'Written communication', 'Presentation',
  'Public speaking', 'Active listening', 'Negotiation', 'Persuasion',
  
  // Collaboration
  'Teamwork', 'Collaboration', 'Cross-functional', 'Leadership', 'Mentoring',
  'Coaching', 'Facilitation', 'Conflict resolution',
  
  // Problem Solving
  'Problem solving', 'Critical thinking', 'Analytical thinking', 'Creative thinking',
  'Innovation', 'Strategic thinking', 'Decision making', 'Troubleshooting',
  
  // Project Management
  'Project management', 'Time management', 'Prioritization', 'Organization',
  'Planning', 'Scheduling', 'Resource management', 'Risk management',
  
  // Personal Qualities
  'Adaptability', 'Flexibility', 'Self-motivated', 'Proactive', 'Initiative',
  'Accountability', 'Reliability', 'Integrity', 'Work ethic', 'Professionalism',
  'Detail-oriented', 'Results-driven',
  
  // Learning & Growth
  'Fast learner', 'Continuous learning', 'Growth mindset', 'Curiosity',
  'Self-improvement', 'Trainable',
  
  // Client Relations
  'Client-facing', 'Customer service', 'Stakeholder management', 'Relationship building',
  'Empathy', 'Emotional intelligence',
  
  // Execution
  'Execution', 'Delivery', 'Meeting deadlines', 'Multitasking', 'Efficiency',
  'Productivity', 'Quality assurance',
];
