// Facts the chatbot may use. Kept on the server so the prompt is not editable by visitors.
export const knowledgeBase = [
  // Education
  "Ekagra (who also goes by Gray) graduated from Arizona State University in May 2026 with a Bachelor of Science in Computer Science, a perfect 4.0/4.0 GPA, and Summa Cum Laude. He was also an Exchange Student in Artificial Intelligence and Machine Learning at Stanford University (June 2026). Relevant courses include Data Structures & Algorithms, Software Engineering, Distributed Systems, and Machine Learning.",

  // Work Experience - Airbnb (Current)
  "Ekagra currently works full time as a Software Engineer at Airbnb in San Francisco, CA (July 2026 to present). He is optimizing GenAI tracing infrastructure by contributing upstream improvements to the open-source Jaeger project, including performance and reliability fixes and query-path improvements. He also built and productionized an OpenSearch ISM (Index State Management) metrics exporter for AI observability infrastructure, which collects index-management states across clusters and exports metrics for monitoring and alerting.",

  // Work Experience - Snowflake
  "Previously worked as a Software Engineer Intern - AI/ML at Snowflake in Menlo Park, CA (January 2026 to April 2026). He designed sharded throughput controllers for LLM queries to isolate blast radius during traffic spikes, improving system reliability while reducing memory footprint by around 70%. He also built a tokenizer and an estimation layer for all incoming queries, enabling adaptive pacing and scheduling to improve stability and resource utilization in the inference pipeline for Snowflake's Cortex-Code AI platform.",

  // Work Experience - Qualcomm
  "Worked as a Software Engineer Intern (Capstone) at Qualcomm in San Diego, CA (August 2025 to December 2025). Developed an AI-powered Financial Insights Engine leveraging AI100 for real-time stock analysis, trend forecasting, and smart comparisons; optimized high-throughput inference pipelines for large-scale financial data processing.",

  // Work Experience - Airbnb (Internship)
  "Before joining full time, he worked as a Software Engineer Intern at Airbnb in San Francisco, CA (May 2025 to August 2025). He optimized a cloud-native search and analytics engine by replacing Apache Kafka with direct write-ahead log (WAL) ingestion into AWS S3, resulting in around $1.1 million in infrastructure savings over the next 5 years. He also built and deployed a Kubernetes cluster to test and manage ingestion of logs and traces from multiple ML models, ensuring scalability and reliability across petabytes of data and millions of users.",

  // Work Experience - Edupoint
  "Worked as a Software Engineer Intern at Edupoint Educational Systems in Phoenix, AZ (January 2025 to April 2025). He built a Python-based, multi-LLM agent leveraging retrieval-augmented generation (RAG) with vector embedding based search over academic records and queries, reducing support resolution time by 42% for 5M+ students.",

  // Work Experience - Carnegie Mellon
  "Worked as a Machine Learning Researcher at Carnegie Mellon University in Pittsburgh, PA (June 2024 to August 2024). He optimized and fine-tuned open-source large language models using Ollama, Hugging Face Transformers, and PyTorch, achieving a 35% improvement in data extraction from enterprise documents and technical reports.",

  // Work Experience - Carrier
  "Worked as a Software Engineer Intern at Carrier remotely (May 2022 to August 2022). He designed and implemented Go, C++, and SQL based in-memory Database Engine to accurately track sales, returns, and inventory, enhancing stock management practices and reducing record discrepancies by 18%.",

  // Technical Skills - Programming Languages
  "Ekagra's programming languages include Python, C++, Go, Rust, Java, and TypeScript. He's proficient across multiple paradigms from systems programming to web development.",

  // Technical Skills - Frameworks & Libraries
  "His frameworks and libraries expertise includes PyTorch, TensorFlow, NumPy, LangChain, Node.js, React, and Angular, spanning machine learning and web development.",

  // Technical Skills - Tools & Cloud
  "He's experienced with tools and cloud platforms including Apache Kafka, Spark, Kubernetes, Docker, Spinnaker, MongoDB, SQL, Linux, Git, AWS, and GCP for cloud computing, containerization, and distributed systems.",

  // Publications - Behavior Beyond Text
  "Ekagra is the first author of \"Behavior Beyond Text\", an AI safety paper at the NeurIPS AIW 2026 workshop. It shows that text-based refusals often fail to transfer to tool-calling agents, tested across 5 LLMs with a custom benchmark, and analyzes refusal behavior through mechanistic interpretability.",

  // Projects - SlipStream
  "SlipStream won the Y Combinator Hackathon and is built with Python, FastAPI, Laminar, OpenAI, and MongoDB. It is a shared execution graph that captures web-agent task trajectories and guides future agents toward successful paths, reducing redundant exploration and LLM tool usage.",

  // Projects - Clarifyd
  "Clarifyd won the Treehacks (Stanford) Google Track and is built with Python, FastAPI, Gemini, Convex, and AssemblyAI. It is an AI classroom co-pilot that delivers real-time transcription, auto-generated explainer videos, adaptive quizzes, and live teaching analytics to make lectures interactive and data-driven.",

  // Projects - Live-it
  "Live-it won the UC Berkeley AI Hackathon and uses Python, VGGT, Gemini API, Gaussian Splatting, React, and Node.js. It integrates Google's Veo3 API to generate cinematic videos from prompts, trained on VGGT neural network and Gaussian Splatting for AI-based inference of a 3D scene, enabling real-time prompt-to-3D walkthroughs.",

  // Awards & Leadership
  "Ekagra achieved USACO Gold in the United States Computing Olympiad, completed the Machine Learning Specialization from Stanford, served as a Section Leader (Teaching Assistant) at Stanford, won Stanford TreeHacks and the UC Berkeley AI Hackathon, leads the Anthropic Claude Developer Club at ASU, is the Technical Lead for Google Developer Student Club at ASU, and is a Technical Lead at SoDA.",

  // Contact & Location
  "Ekagra is based in San Francisco, CA. You can reach him through his website EkagraGupta.com, email ekagra1605@gmail.com, message on +1 (602)-515-5268, or connect on LinkedIn (linkedin.com/in/ekagra16), LeetCode, and GitHub (github.com/ekagra1602).",

  // Personal Interests
  "Outside of technology, Ekagra enjoys soccer, playing guitar, hiking, rock climbing, and scuba diving. He's passionate about both outdoor adventures and creative pursuits, balancing his technical career with diverse hobbies."
];
