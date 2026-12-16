ConceptLab
Explore Organic Chemistry. Visualize Every Bond. Understand Every Transformation.

ConceptLab is a free, interactive organic chemistry learning platform designed to help students, educators, and chemistry enthusiasts understand organic molecules through visual exploration.

Instead of relying only on textbook diagrams and static illustrations, ConceptLab makes organic chemistry more intuitive by allowing users to explore molecular structures, inspect chemical bonds, visualize molecules in 2D and 3D, and understand how organic compounds transform through chemical reactions.

The goal is simple: make organic chemistry easier to see, explore, and understand.

About the Project

Organic chemistry involves understanding how carbon-containing compounds are structured, how atoms connect through covalent bonds, how molecular geometry affects their arrangement, and how chemical reactions transform one molecule into another.

These concepts can be difficult to visualize using traditional learning materials.

ConceptLab addresses this challenge through an interactive visual environment where users can enter chemical information, explore molecular structures, and investigate organic transformations.

Whether someone is learning basic hydrocarbons or exploring more advanced organic reaction mechanisms, ConceptLab aims to provide a clear visual explanation of the underlying chemistry.

Core Objectives
Make molecular structures easier to understand through interactive visualization.
Help learners identify atoms, bonds, rings, and functional groups.
Provide clear 2D molecular representations and optional 3D visualization.
Demonstrate how organic molecules transform into other compounds.
Visualize reaction pathways, intermediates, bond breaking, and bond formation.
Make organic chemistry concepts accessible to learners at different educational levels.
Provide a free platform without mandatory accounts or authentication.
Key Features
1. Molecular Structure Explorer

Explore organic molecules by entering valid chemical representations, such as SMILES strings or supported molecular names.

The platform should provide:

2D molecular structure visualization.
Atom and bond identification.
Single, double, and triple bond representation.
Ring and chain structures.
Element-specific coloring.
Molecular connectivity information.
Functional group identification where supported.

Users should be able to inspect the relationship between atoms and understand how molecular structures are connected.

2. Interactive 2D Molecular Visualization

Molecular structures should be rendered in clean, scientifically recognizable 2D representations.

Visualization capabilities include:

Skeletal structures.
Displayed atom labels.
Bond angles and connectivity.
Aromatic rings.
Functional groups.
Highlighted atoms and bonds.
Molecular annotations.

Users should be able to download molecular structures as PNG or SVG images.

3. Interactive 3D Molecular Visualization

Where suitable molecular information is available, ConceptLab should provide an optional 3D representation.

The 3D environment should support:

Molecular rotation.
Zooming and panning.
Atom and bond visualization.
Element-based atom coloring.
Different molecular display styles.
Spatial molecular arrangements.
Stereochemical visualization where supported.

The purpose of 3D visualization is to help learners understand molecular geometry, spatial arrangements, and stereochemistry.

4. Organic Reaction and Transformation Explorer

ConceptLab should not restrict users to entering only a molecular formula or a single chemical name.

Users should be able to explore organic transformations using natural-language descriptions of their intended chemical changes.

Example:

Starting material: Benzene
Desired transformation: Create allylbenzene from benzene.

The platform should attempt to interpret the transformation and present an appropriate chemically validated pathway when supported.

A reaction explanation may include:

Starting molecular structure.
Required transformation.
Relevant reagents and conditions.
Individual reaction steps.
Intermediate molecular structures.
Bond-breaking and bond-forming changes.
Final product structure.
2D molecular representation at each stage.
Optional 3D representations where appropriate.

The platform should explain the transformation rather than simply displaying the final product.

Importantly, it must distinguish between chemically validated transformations, proposed pathways, and unsupported requests. It should never invent a reaction mechanism or present an uncertain transformation as established chemistry.

5. Reaction Mechanism Visualization

Organic reaction mechanisms should be represented visually wherever the underlying chemistry is supported.

Potential visual elements include:

Curved electron-pushing arrows.
Electron-pair movement.
Bond formation and bond cleavage.
Reaction intermediates.
Partial charges.
Formal charges.
Reaction-step annotations.

These visual explanations should help learners understand what changes during a reaction and why.

6. Chemical Structure Export

Users should be able to export their molecular visualizations for personal learning and educational use.

Supported export formats:

PNG
SVG

Exported structures should retain readable atom labels, bond representations, and appropriate visual styling.

Organic Chemistry Scope

ConceptLab focuses specifically on organic chemistry.

Its learning scope includes:

Subject Area	Concepts
Hydrocarbons	Alkanes, alkenes, alkynes and aromatic hydrocarbons
Molecular Bonding	Covalent bonds, bond order and hybridization
Functional Groups	Alcohols, ethers, aldehydes, ketones, acids, esters, amines and amides
Molecular Structures	Chains, branches, rings and cyclic compounds
Isomerism	Structural, positional, geometrical and optical isomerism
Stereochemistry	Chirality, enantiomers and spatial arrangements
Organic Reactions	Addition, substitution, elimination and rearrangement
Reaction Mechanisms	Electron movement, intermediates and bond transformations
Organic Synthesis	Starting materials, reagents, reaction pathways and products
Heteroatom Chemistry	Organic compounds containing oxygen, nitrogen, sulfur, phosphorus and halogens

The platform is intended to support different levels of organic chemistry learning, from introductory molecular structures to more advanced reaction mechanisms and synthesis.

Technology Stack

ConceptLab is built using modern frontend technologies and local computational chemistry tools.

Technology	Purpose
React 19	User interface
TypeScript	Type safety and maintainable code
Vite	Development and production build tooling
Tailwind CSS v4	Styling and responsive layouts
shadcn/ui with Base UI	Accessible interface components
Lucide React	Interface icons
RDKit	Molecular chemistry processing and depiction
SMILES Drawer	2D molecular structure rendering
Three.js	3D molecular visualization
React Three Fiber	React integration for 3D rendering
React Three Drei	3D scene utilities and controls
Zustand	Application state management
Playwright	Browser-based testing
Vitest	Unit and component testing
Chemistry Processing

RDKit is the primary chemistry toolkit for molecular parsing, structure handling, and molecular depiction.

SMILES Drawer provides an additional option for 2D structure visualization.

Three.js and React Three Fiber provide the foundation for interactive 3D molecular representations.

The application should use local computational logic and chemistry libraries rather than depending on external AI services, commercial chemistry APIs, or remote molecular-processing services.

Architecture and Privacy

ConceptLab is designed as a frontend-focused application.

Its initial architecture does not require:

A backend server.
A relational or document database.
User registration.
Login or authentication.
Cloud-based experiment storage.
External AI APIs.
Paid chemistry APIs.
Temporary Session Data

Experiment data may be maintained locally in browser storage during an active session to prevent accidental loss when the page is refreshed.

The application should clear temporary experiment data when the session ends, according to the chosen session-storage lifecycle.

No permanent user account or centralized experiment history is required.

Free Access

ConceptLab is intended to be free and accessible without mandatory authentication or subscriptions.

Educational Philosophy

ConceptLab is a concept-based learning environment.

It is not intended to be a conventional learning management system, examination platform, or question bank.

There are no quizzes, competitive tests, homework submission systems, or mandatory learning assessments.

Instead, the platform encourages exploration and understanding through molecular visualization.

The learning experience should answer questions such as:

How are atoms connected in this molecule?
Why does carbon form four covalent bonds?
What makes a double bond different from a single bond?
How does a functional group change molecular structure?
How are two isomers structurally different?
What happens to molecular bonds during an organic reaction?
How does a starting compound transform into a different organic molecule?
What does the resulting molecule look like in three dimensions?

The intention is to help learners develop a stronger visual and conceptual understanding of organic chemistry.

Development Principles

ConceptLab follows these engineering principles:

Scientific Accuracy: Chemical structures and transformations must be chemically valid.
Visual Clarity: Molecular representations should be clean, readable, and scientifically recognizable.
Modular Architecture: Chemistry processing, visualization, and interface logic should remain separated.
Performance: Molecular rendering should remain responsive, including for more complex structures.
Accessibility: The interface should be usable across different screen sizes and educational levels.
Privacy: Avoid unnecessary collection or permanent storage of user data.
Maintainability: Use TypeScript, reusable components, clear abstractions, and automated tests.
Graceful Limitations: Unsupported molecular inputs or transformations should produce clear explanations rather than misleading results.
Running Locally
Requirements
Node.js
npm
Git
Installation

1. Clone the repository:

bash
git clone https://github.com/RIYA1001/ConceptLab.git


2. Navigate into the project directory:

bash
cd ConceptLab


3. Install dependencies:

bash
npm install


4. Start the development server:

bash
npm run dev


Vite will provide a local development URL in the terminal.

Production Build

To generate an optimized production build:

bash
npm run build

Code Quality

To run ESLint:

bash
npm run lint

Testing

To execute the test suite:

bash
npm run test:run

Project Vision

ConceptLab aims to make organic chemistry more visual, interactive, and approachable.

A molecular structure should not remain just a collection of letters, numbers, and bond lines in a textbook. Learners should be able to explore its atoms, understand its geometry, inspect its functional groups, and see how it changes through chemical reactions.

By combining computational chemistry, 2D molecular depiction, and interactive 3D visualization, ConceptLab aims to create a practical learning environment where understanding chemistry becomes an experience of exploration.

ConceptLab — Don't just study molecular structures. Explore them.

License

The project license will be specified by the repository maintainers.