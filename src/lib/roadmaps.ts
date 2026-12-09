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