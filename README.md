<p align="center"><img src="docs/icons/protonode_icon.png" alt="Protonode Icon" style="width:164px; height:auto;" align="center"></p>

<h1 align="center"><u>PROTONODE</u></h1>

<br>
<p align="center">
    <a href="https://github.com/X00LA/Protonode/releases"><img src="https://img.shields.io/github/v/release/X00LA/Protonode?label=release&color=blue" alt="release"></a>
    <a href="https://www.gnu.org/licenses/agpl-3.0.html"><img src="https://img.shields.io/badge/license-AGPL--3.0-green" alt="agpl-3.0"></a>
    <a href="https://github.com/X00LA/Protonode/issues"><img src="https://img.shields.io/badge/-report_bug-red?logo=openbugbounty&logoColor=white&logoSize=auto&labelColor=gray" alt="report bug"></a>
</p>



<p style="color: red; font-weight: bold;">🚨 CAUTION 🚨</p>
<p>This project is still under active development. Use at your own risk and report any issues you encounter.
Features and functionality may change frequently, and stability is not guaranteed.</p>  
<br><br>
<p><img src="https://img.shields.io/badge/CONTRIBUTE-%20-orange?logo=kedro&logoColor=white&logoSize=auto&labelColor=orange" alt="contribute"></p>
<p>You can contribute to this project by testing the software, providing feedback, submitting pull requests, reporting issues, or suggesting new features.</p>
<br>
<p>Thanks to all people that have contributed to this project, whether through code, testing, feedback, or suggestions. Your support is greatly appreciated.</p>
<br><br>
<p><img src="https://img.shields.io/badge/FEATURES-%20-blue?logo=kedro&logoColor=white&logoSize=auto&labelColor=blue" alt="features"></p>
<p>Protonode is a local, open tool for planning games and fictional worlds. These key features are planned:</p>
<ul>
    <li><b>Visual editor:</b> create, move and connect nodes by drag and drop</li>
    <li><b>Typed nodes and connections:</b> characters, locations, mechanics, levels and story elements, linked by relations such as "requires" or "unlocks"</li>
    <li><b>Rich content:</b> Markdown, tags, custom properties and images on every node</li>
    <li><b>Search and filters:</b> find nodes and connections quickly, even in large projects</li>
    <li><b>Open file format:</b> text-based and documented</li>
    <li><b>Team server:</b> work on projects together in the browser over the local network</li>
    <li><b>Optional AI assistance:</b> local models or online providers</li>
    <li><b>Plugins:</b> extend Protonode with your own node types, formats and tools</li>
</ul>
<br><br>
<p><img src="https://img.shields.io/badge/SCREENSHOTS-%20-purple?logo=kedro&logoColor=white&logoSize=auto&labelColor=purple" alt="screenshots"></p>
<p align="center">
    <a href="docs/screenshots/screenshot_1.webp"><img style="width:320px; height:auto;" src="docs/screenshots/screenshot_1.webp" alt="Screenshot 1"></a>
    <a href="docs/screenshots/screenshot_2.webp"><img style="width:320px; height:auto;" src="docs/screenshots/screenshot_2.webp" alt="Screenshot 2"></a>
    <a href="docs/screenshots/screenshot_3.webp"><img style="width:320px; height:auto;" src="docs/screenshots/screenshot_3.webp" alt="Screenshot 3"></a>
</p>
<br><br>
<p><img src="https://img.shields.io/badge/COMPATIBILITY-%20-green?logo=kedro&logoColor=white&logoSize=auto&labelColor=green" alt="compatibility"></p>
<p>Protonode is being developed as a desktop app for the following platforms, in order of priority:</p>
<ul>
    <li><b>Windows:</b> main platform</li>
    <li><b>Linux:</b> second main platform</li>
    <li><b>macOS:</b> planned with low priority</li>
</ul>
<p>A server version for shared use in the browser is planned for a later milestone.</p>
<br><br>
<p><img src="https://img.shields.io/badge/START-%20-darkgreen?logo=kedro&logoColor=white&logoSize=auto&labelColor=darkgreen" alt="start"></p>
<p>Protonode does not need to be installed. Keep all files of its folder together.</p>
<ul>
    <li><b>Windows:</b> open the folder <code>Protonode-windows</code> and double-click <code>Protonode.exe</code>. For quick access, right-click it and create a shortcut.</li>
    <li><b>Linux (x64):</b> unpack <code>Protonode-linux-x64.tar.gz</code> and double-click <code>Protonode.desktop</code>. Some desktops ask first whether you trust the file. If your file manager opens it as text (e.g. on GNOME), right-click <code>start.sh</code> and choose "Run as a Program". After the first start, Protonode is also in the application menu.</li>
</ul>
<br><br>
<p><img src="https://img.shields.io/badge/ROADMAP-%20-rebeccapurple?logo=kedro&logoColor=white&logoSize=auto&labelColor=rebeccapurple" alt="roadmap"></p>
<p>These are the planned milestones. See the <a href="ROADMAP.md">full roadmap</a> for details.</p>
<ul>
    <li><b>Milestone 1:</b> Usable editor</li>
    <li><b>Milestone 2:</b> Larger projects</li>
    <li><b>Milestone 3:</b> Team server</li>
    <li><b>Milestone 4:</b> AI assistance</li>
    <li><b>Milestone 5:</b> Plugins</li>
</ul>
<br><br>
<p><img src="https://img.shields.io/badge/DEVELOPMENT-%20-teal?logo=kedro&logoColor=white&logoSize=auto&labelColor=teal" alt="development"></p>
<p>You need <a href="https://nodejs.org">Node.js</a> 22.12 or newer. Run these commands in the project folder:</p>
<ul>
    <li><code>npm install</code> installs all dependencies</li>
    <li><code>npm run dev</code> starts the app and applies code changes immediately</li>
    <li><code>npm test</code> runs the tests</li>
    <li><code>npm run typecheck</code> checks the types</li>
    <li><code>npm run build</code> builds the app, <code>npm start</code> runs that build</li>
    <li><code>npm run package:win</code> creates <code>release/Protonode-windows</code></li>
    <li><code>npm run package:linux</code> creates <code>release/Protonode-linux-x64.tar.gz</code></li>
</ul>
<p>The structure of the code is described in <a href="docs/ARCHITECTURE.md">docs/ARCHITECTURE.md</a>.</p>
<br><br>
<p align="center">
This project is licensed under the <a href="LICENSE.md">GNU Affero General Public License v3.0</a>.
</p>
<hr>
<p align="center">
&copy; 2026 Markus Petautschnig
</p>