export type Level = "beginner" | "intermediate" | "advanced";

export type Module = { key: string; level: Level; title: string; text: string; exercise: string };

export type Track = {
  slug: string;
  title: string;
  intro: string;
  prerequisites: string;
  modules: Module[];
  resources: { name: string; url: string; note: string }[];
  projects: string[];
  careers: string[];
};

export const tracks: Track[] = [
  {
    slug: "python",
    title: "Python Programming",
    intro: "Python is a beginner-friendly language used in web development, automation, data science and AI.",
    prerequisites: "None. You only need a computer and the habit of practicing a little every day.",
    modules: [
      { key: "py-basics", level: "beginner", title: "Variables, types and input/output", text: "Store numbers, text and true/false values, and print results.", exercise: "Write a program that asks for your name and age and prints a sentence about you." },
      { key: "py-control", level: "beginner", title: "Conditions and loops", text: "Make decisions with if/else and repeat work with for and while.", exercise: "Build a number-guessing game." },
      { key: "py-functions", level: "beginner", title: "Functions", text: "Group code into reusable pieces with parameters and return values.", exercise: "Write functions for a simple calculator." },
      { key: "py-data", level: "intermediate", title: "Lists, dictionaries and sets", text: "Organize collections of data and loop over them.", exercise: "Count how often each word appears in a paragraph." },
      { key: "py-files", level: "intermediate", title: "Files and error handling", text: "Read and write files and handle mistakes safely with try/except.", exercise: "Build a to-do list that saves to a file." },
      { key: "py-oop", level: "intermediate", title: "Modules and classes", text: "Split code into files and model things with classes.", exercise: "Model a library with Book and Member classes." },
      { key: "py-testing", level: "advanced", title: "Testing and virtual environments", text: "Write automated tests and keep project packages separate.", exercise: "Add tests to your calculator." },
      { key: "py-apis", level: "advanced", title: "Working with web APIs", text: "Request data from a web service and use it in a program.", exercise: "Show a weather forecast from a free public API." },
    ],
    resources: [
      { name: "Official Python tutorial", url: "https://docs.python.org/3/tutorial/", note: "Free, from the Python project" },
      { name: "CS50's Introduction to Programming with Python", url: "https://cs50.harvard.edu/python/", note: "Free university course" },
      { name: "freeCodeCamp", url: "https://www.freecodecamp.org/", note: "Free interactive lessons" },
    ],
    projects: ["Number-guessing game", "Command-line to-do app", "Weather app using a public API"],
    careers: ["Software Developer", "Data Analyst", "Automation Engineer"],
  },
  {
    slug: "web",
    title: "Web Development",
    intro: "Build websites and web apps: what people see in the browser and the server behind it.",
    prerequisites: "Basic computer skills. Knowing a little programming helps but is not required.",
    modules: [
      { key: "web-html", level: "beginner", title: "HTML structure", text: "Headings, paragraphs, links, images, lists and forms.", exercise: "Build a one-page personal profile." },
      { key: "web-css", level: "beginner", title: "CSS styling and layout", text: "Colors, spacing, flexbox and grid.", exercise: "Style your profile page and make it look good." },
      { key: "web-js", level: "beginner", title: "JavaScript basics", text: "Variables, functions, events and changing the page.", exercise: "Build a counter button and a simple quiz." },
      { key: "web-responsive", level: "intermediate", title: "Responsive design", text: "Make pages work well on phones and desktops.", exercise: "Make your profile page work on a small screen." },
      { key: "web-fetch", level: "intermediate", title: "Fetching data from APIs", text: "Load live data into a page with fetch.", exercise: "Show a list of items loaded from a public API." },
      { key: "web-react", level: "intermediate", title: "A frontend framework (React)", text: "Build pages from reusable components with state.", exercise: "Rebuild your quiz as React components." },
      { key: "web-backend", level: "advanced", title: "Backends and databases", text: "Store and read data with a server and a database.", exercise: "Build a notes app that saves to a database." },
      { key: "web-security", level: "advanced", title: "Authentication, security and deployment", text: "Log users in safely, validate input and put a site online.", exercise: "Add login to your notes app and deploy it." },
    ],
    resources: [
      { name: "MDN Web Docs", url: "https://developer.mozilla.org/", note: "Free, trusted reference for web technologies" },
      { name: "freeCodeCamp", url: "https://www.freecodecamp.org/", note: "Free interactive lessons and certifications" },
      { name: "roadmap.sh", url: "https://roadmap.sh/", note: "Community roadmaps to see the big picture" },
    ],
    projects: ["Personal portfolio site", "Quiz app", "Notes app with login"],
    careers: ["Frontend Developer", "Backend Developer", "Full Stack Developer"],
  },
  {
    slug: "machine-learning",
    title: "Machine Learning",
    intro: "Teach computers to find patterns in data and make predictions.",
    prerequisites: "Basic Python and comfort with school-level math. Finish the Python track first if needed.",
    modules: [
      { key: "ml-data", level: "beginner", title: "Python for data (NumPy and pandas)", text: "Load, clean and summarize tables of data.", exercise: "Load a free dataset and answer 5 questions about it." },
      { key: "ml-viz", level: "beginner", title: "Data visualization", text: "Make charts that explain what the data shows.", exercise: "Plot three different charts from your dataset." },
      { key: "ml-concepts", level: "beginner", title: "Core ideas", text: "Training and test data, features, labels, overfitting.", exercise: "Explain overfitting in your own words with an example." },
      { key: "ml-supervised", level: "intermediate", title: "Supervised learning with scikit-learn", text: "Train regression and classification models.", exercise: "Predict house prices or classify flowers." },
      { key: "ml-eval", level: "intermediate", title: "Evaluating models", text: "Accuracy, precision, recall and cross-validation.", exercise: "Compare two models and explain which is better and why." },
      { key: "ml-features", level: "intermediate", title: "Feature engineering", text: "Turn raw data into useful inputs for models.", exercise: "Improve a model by adding two new features." },
      { key: "ml-nn", level: "advanced", title: "Neural networks", text: "Layers, training and a deep learning library.", exercise: "Train a digit-recognition network." },
      { key: "ml-deploy", level: "advanced", title: "Sharing and responsible use", text: "Package a model, check for bias and explain its limits.", exercise: "Wrap a model in a small web app and document its limits." },
    ],
    resources: [
      { name: "Kaggle Learn", url: "https://www.kaggle.com/learn", note: "Free short courses with practice" },
      { name: "scikit-learn documentation", url: "https://scikit-learn.org/stable/", note: "Official guides and examples" },
      { name: "roadmap.sh", url: "https://roadmap.sh/", note: "Community roadmaps to see the big picture" },
    ],
    projects: ["Predict house prices", "Spam message classifier", "Image digit recognizer"],
    careers: ["Machine Learning Engineer", "Data Scientist", "AI Engineer"],
  },
];


const mod = (key: string, level: Level, title: string, text: string, exercise: string): Module => ({ key, level, title, text, exercise });
const res = (name: string, url: string, note: string) => ({ name, url, note });

tracks.push(
  {
    slug: "ai",
    title: "Artificial Intelligence",
    intro: "Understand what AI can and cannot do, use existing AI models, and build small AI-powered tools responsibly.",
    prerequisites: "Basic Python helps. Finish the Python track first if you are new to programming.",
    modules: [
      mod("ai-what", "beginner", "What AI is and is not", "Artificial intelligence, machine learning and deep learning: how they differ, where they are used, and their limits.", "List 5 AI tools you use and write what task each one does."),
      mod("ai-data", "beginner", "Learning from examples", "AI systems learn patterns from data, so the quality of the data shapes the quality of the results.", "Collect 20 examples of two categories and describe how you would tell them apart."),
      mod("ai-models", "intermediate", "Using pretrained models", "Use a ready-made model through a library or a service instead of training your own.", "Classify the mood of 10 sentences with a pretrained model and check the results yourself."),
      mod("ai-prompt", "intermediate", "Prompting and checking AI output", "Write clear instructions for AI tools and always verify answers against reliable sources.", "Ask an AI the same question three different ways, compare the answers, and verify one in official documentation."),
      mod("ai-ethics", "advanced", "Bias, privacy and responsible AI", "How AI can be unfair or leak private data, and how builders reduce these risks.", "Write a one-page note on the risks of an AI app idea and how you would reduce them."),
      mod("ai-app", "advanced", "Building a small AI-powered app", "Connect an app to an AI service and keep secret keys on the server, never in the browser.", "Build a simple page that sends a question to an AI service and shows the answer."),
    ],
    resources: [
      res("Google Machine Learning Crash Course", "https://developers.google.com/machine-learning/crash-course", "Free course from Google"),
      res("Hugging Face Learn", "https://huggingface.co/learn", "Free courses on modern AI models"),
      res("fast.ai courses", "https://course.fast.ai/", "Free practical deep learning course"),
    ],
    projects: ["Sentiment checker", "Study-notes summarizer", "Simple image classifier demo"],
    careers: ["AI Engineer", "Machine Learning Engineer", "Research Intern"],
  },
  {
    slug: "app-development",
    title: "App Development",
    intro: "Build mobile apps that people can use on their phones, from first screen to release.",
    prerequisites: "Basics of one programming language. A phone or an emulator to test on.",
    modules: [
      mod("app-basics", "beginner", "How apps are built", "Native and cross-platform apps, screens, navigation and the app life cycle.", "Sketch three screens of an app idea on paper and draw how they connect."),
      mod("app-ui", "beginner", "Layouts and components", "Build screens from buttons, text, images and lists, and make them fit different phone sizes.", "Build a profile screen with a photo, a name and a button."),
      mod("app-state", "intermediate", "State and user input", "Keep track of what the user does and update the screen when data changes.", "Build a to-do list that adds and removes items."),
      mod("app-data", "intermediate", "Storing data and calling APIs", "Save data on the device and load information from the internet.", "Show a list from a public API and let the user save favorites."),
      mod("app-quality", "advanced", "Testing and handling errors", "Test on real devices, handle slow or missing internet, and fix crashes.", "Test your app on a phone and fix three problems you find."),
      mod("app-publish", "advanced", "Preparing for release", "Icons, permissions, privacy information and the rules of app stores.", "Write the privacy notes your app would need and list the permissions it uses."),
    ],
    resources: [
      res("Android Developers courses", "https://developer.android.com/courses", "Official free courses from Google"),
      res("Flutter documentation", "https://docs.flutter.dev/", "Official guides for building apps with Flutter"),
      res("React Native documentation", "https://reactnative.dev/docs/getting-started", "Official guides for building apps with React Native"),
    ],
    projects: ["To-do app", "Habit tracker", "Weather app"],
    careers: ["Mobile App Developer", "Frontend Developer", "Full Stack Developer"],
  },
  {
    slug: "data-science",
    title: "Data Science",
    intro: "Collect, clean and analyze data, and explain what it shows honestly.",
    prerequisites: "Basic Python and school-level statistics. Finish the Python track first if needed.",
    modules: [
      mod("ds-clean", "beginner", "Collecting and cleaning data", "Load data into tables and fix missing values, duplicates and wrong formats with pandas.", "Clean a messy CSV file and write down every change you made."),
      mod("ds-stats", "beginner", "Describing data with statistics", "Mean, median, spread and correlation, and what they do and do not tell you.", "Summarize a dataset and write three things that stand out."),
      mod("ds-viz", "intermediate", "Charts that tell a story", "Choose the right chart and avoid charts that mislead.", "Make three charts from one dataset and write a short paragraph of findings."),
      mod("ds-sql", "intermediate", "SQL for data", "Ask questions of a database with SELECT, WHERE, GROUP BY and JOIN.", "Answer five questions about a sample database using SQL queries."),
      mod("ds-model", "advanced", "Simple prediction and evaluation", "Train a basic model, test it on new data and measure how wrong it is.", "Predict a number from a dataset and report your error."),
      mod("ds-comm", "advanced", "Presenting results honestly", "Explain findings, uncertainty and limits to people who are not technical.", "Present your findings to a friend and list two limits of your analysis."),
    ],
    resources: [
      res("Kaggle Learn", "https://www.kaggle.com/learn", "Free short courses with practice"),
      res("pandas documentation", "https://pandas.pydata.org/docs/", "Official guides for data tables in Python"),
      res("freeCodeCamp", "https://www.freecodecamp.org/", "Free interactive lessons"),
    ],
    projects: ["Analysis of a public dataset", "Simple data dashboard", "Prediction notebook"],
    careers: ["Data Analyst", "Data Scientist", "Machine Learning Engineer"],
  },
  {
    slug: "cybersecurity",
    title: "Cybersecurity",
    intro: "Learn how systems are attacked and defended, and build safe habits and safe software.",
    prerequisites: "Basic computer and internet knowledge. Important: only practice on systems you own or on legal training platforms that give you permission. Attacking other people's systems is illegal.",
    modules: [
      mod("cs-basics", "beginner", "Security basics", "Confidentiality, integrity and availability, and common threats such as phishing and malware.", "List the risks to a personal email account and how you would reduce each one."),
      mod("cs-network", "beginner", "How networks and the web work", "IP addresses, DNS, HTTP and HTTPS, and why encryption matters.", "Explain in your own words what happens when you open a website."),
      mod("cs-hygiene", "intermediate", "Passwords, logins and updates", "Strong passwords, password managers, two-step login, updates and backups.", "Set up a password manager and two-step login on your own accounts."),
      mod("cs-web", "intermediate", "Common web vulnerabilities", "The OWASP Top 10 list of the most common web security problems.", "For three vulnerabilities, describe how a developer prevents each one."),
      mod("cs-labs", "advanced", "Legal practice labs", "Practice finding and fixing weaknesses in safe, legal training environments.", "Complete beginner exercises on a legal training platform and write up what you learned."),
      mod("cs-response", "advanced", "Incident response and reporting", "What to do when something goes wrong: contain it, recover, and report it.", "Write a short plan for what to do if one of your accounts is hacked."),
    ],
    resources: [
      res("OWASP Top Ten", "https://owasp.org/www-project-top-ten/", "The standard list of web security risks"),
      res("PortSwigger Web Security Academy", "https://portswigger.net/web-security", "Free web security training with legal labs"),
      res("roadmap.sh Cyber Security", "https://roadmap.sh/cyber-security", "Community roadmap to see the big picture"),
    ],
    projects: ["Security checklist for a small website", "Guide to choosing strong passwords", "Write-up of a training lab"],
    careers: ["Cybersecurity Analyst", "Security Engineer", "Cloud Security Engineer"],
  },
  {
    slug: "robotics",
    title: "Robotics",
    intro: "Combine electronics, programming and mechanics to build machines that sense and move.",
    prerequisites: "Basic programming. School-level physics helps. Always follow safety rules when working with electricity and batteries.",
    modules: [
      mod("rb-basics", "beginner", "Parts of a robot", "Sensors, controllers and actuators, and how they work together.", "Draw a block diagram of a robot that avoids obstacles."),
      mod("rb-electronics", "beginner", "Basic electronics", "Voltage, current, resistance, simple circuits and electrical safety.", "Build an LED circuit on a breadboard and explain how it works."),
      mod("rb-micro", "intermediate", "Programming a microcontroller", "Write code for a board such as an Arduino and read sensors.", "Read a distance sensor and print the values."),
      mod("rb-motion", "intermediate", "Motors and movement", "Control motors for speed and direction.", "Make a small vehicle drive in a square."),
      mod("rb-control", "advanced", "Sensing and feedback control", "Use sensor readings to correct movement, for example line following.", "Build a line follower or an obstacle avoider."),
      mod("rb-ros", "advanced", "Robot software with ROS", "Use a common robotics software framework and a simulator.", "Run a simulated robot and send it movement commands."),
    ],
    resources: [
      res("Arduino documentation", "https://docs.arduino.cc/", "Official guides and tutorials"),
      res("ROS documentation", "https://docs.ros.org/", "Official documentation of the Robot Operating System"),
      res("Khan Academy electrical engineering", "https://www.khanacademy.org/science/electrical-engineering", "Free lessons on circuits"),
    ],
    projects: ["Obstacle-avoiding car", "Line-following robot", "Sensor data logger"],
    careers: ["Robotics Engineer", "Embedded Systems Engineer", "Research Intern"],
  },
  {
    slug: "cloud-computing",
    title: "Cloud Computing",
    intro: "Learn how modern software runs on servers you rent over the internet, and how to deploy it.",
    prerequisites: "Basic computer skills. Some command-line experience helps. Warning: cloud free tiers can still charge you, so set billing alerts before you start.",
    modules: [
      mod("cl-basics", "beginner", "What the cloud is", "Infrastructure, platform and software services, and what regions mean.", "Name three apps you use and describe which cloud model each one is closest to."),
      mod("cl-linux", "beginner", "Linux command line", "Move around, manage files and understand permissions.", "Practice creating, copying and protecting files from the command line."),
      mod("cl-compute", "intermediate", "Servers, storage and databases", "Start a small server, store files and use a managed database.", "In a free training lab, start a small server, then stop and delete it."),
      mod("cl-security", "intermediate", "Access and security", "Identity, permissions and the rule of least privilege.", "Write who in a small team should have what access, and why."),
      mod("cl-containers", "advanced", "Containers and Docker", "Package an app with everything it needs so it runs the same everywhere.", "Package a small app in a container and run it."),
      mod("cl-cost", "advanced", "Deployment, monitoring and cost", "Put an app online, watch how it behaves and keep costs under control.", "Set a budget alert and describe how you would monitor your app."),
    ],
    resources: [
      res("Microsoft Learn training", "https://learn.microsoft.com/training/", "Free learning paths, including cloud"),
      res("Google Cloud Skills Boost", "https://www.cloudskillsboost.google/", "Hands-on cloud labs and courses"),
      res("AWS Skill Builder", "https://skillbuilder.aws/", "Free and paid cloud courses"),
    ],
    projects: ["Static website deployment", "Containerized app", "Cost estimate report"],
    careers: ["Cloud Engineer", "DevOps Engineer", "Backend Developer"],
  },
  {
    slug: "software-engineering",
    title: "Software Engineering",
    intro: "Go from writing programs to building software that is planned, tested, shared and maintained.",
    prerequisites: "Comfort with at least one programming language.",
    modules: [
      mod("se-git", "beginner", "Version control with Git", "Track changes, undo mistakes and share code on GitHub.", "Create a repository, make five commits and push it to GitHub."),
      mod("se-plan", "beginner", "Planning and breaking problems down", "Turn an idea into requirements and small tasks.", "Write user stories for a small app idea."),
      mod("se-clean", "intermediate", "Readable code and review", "Clear names, small functions and reading other people's code.", "Improve an old project and explain three changes you made."),
      mod("se-test", "intermediate", "Testing", "Write automated tests that catch mistakes before users do.", "Add automated tests to one of your projects."),
      mod("se-teams", "advanced", "Working in teams", "Branches, pull requests, code reviews and issues.", "Contribute a small fix to an open-source project or a friend's project."),
      mod("se-ship", "advanced", "Shipping and maintaining", "Continuous testing, logging, documentation and fixing problems in live software.", "Set up automatic tests that run on every push to your repository."),
    ],
    resources: [
      res("Git documentation", "https://git-scm.com/doc", "Official guides and the Pro Git book"),
      res("The Missing Semester of Your CS Education", "https://missing.csail.mit.edu/", "Free MIT course on practical developer tools"),
      res("CS50", "https://cs50.harvard.edu/x/", "Free Harvard computer science course"),
    ],
    projects: ["Documented portfolio project", "Open-source contribution", "App with automated tests"],
    careers: ["Software Developer", "Backend Developer", "Full Stack Developer"],
  }
);