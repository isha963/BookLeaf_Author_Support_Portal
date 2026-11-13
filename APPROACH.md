BookLeaf Author Support Portal — Approach Write-up
1. Approach and Priorities

I approached the project by prioritising the core author-support workflow: enabling authors to raise and track support tickets, and allowing administrators to manage tickets and respond efficiently.

I first focused on authentication and role-based access so that authors could access only their own tickets while administrators could manage support requests across authors. I then implemented ticket creation, categorisation, priority assignment, status management, conversations, and internal notes.

Once the core workflow was functional, I added features to improve support efficiency, including unread-message notifications, admin ticket filtering, self-assignment, and AI-assisted response drafting.

2. Technical Decisions and Trade-offs

The application uses React with Vite for the frontend and Node.js with Express for the backend. MongoDB and Mongoose handle persistent data storage.

I followed a modular backend structure, separating routes, controllers, models, middleware, and services. This keeps responsibilities organised and makes individual features easier to maintain and extend.

JWT-based authentication provides stateless API authentication, while role-based middleware protects author and administrator endpoints.

For AI integration, I used Groq to classify incoming tickets and generate suggested support replies. The AI receives relevant ticket information and conversation history so that drafts can take previous messages into account. A predefined BookLeaf knowledge base helps keep responses aligned with the platform's policies.3. Production Readiness and Future Improvements

For a production environment, I would focus on:

Security: Introduce stricter CORS policies, rate limiting, stronger credential management, and comprehensive input validation.

Testing: Add unit, integration, and end-to-end tests for authentication, ticket workflows, permissions, and AI-related functionality.

Scalability: Replace polling-based notification updates with WebSockets or Server-Sent Events and introduce background job processing where appropriate.

Monitoring: Add structured logging, error monitoring, performance tracking, and alerts for failed services.

AI reliability: Add systematic evaluation of generated responses, usage monitoring, and safeguards against inaccurate or unsupported suggestions.

Deployment: Establish automated CI/CD pipelines and separate development, staging, and production environments.4. Overall Consideration

My main priority was to build a functional, maintainable support portal where the core ticket workflow remains reliable while AI improves administrator efficiency. The architecture is designed to support future enhancements without making the essential support process dependent on external AI services