import "./General.css"

export const pageLink = "learn_more_raw.html"

export default function(){
return (
    <main className="website-about">
        <br/><hr/><br/>
        <h1>More About Me</h1>
        <p>Okay, what's different from this compared to the About Me you may ask?</p>
        <p>While the "About Me" is more of a summary about me and my qualities (and is very bland in wording therefore), the Learn More is for you to see the projects and challenges that I have gone through during my first year at ISE.</p>
        <p>I'll start off by demonstrating some of my teamwork experiences so far in the course.</p>
        <br/><hr/><br/>

        <h2>Teamwork Experiences</h2>
        <ul>
            <li>
                <p> <b>Tines Hackathon:</b> <br/>
                    This was an event organized on the 2nd of December, 2026 at the ISE building in UL; where I had the pleasure of working with a team of 6 people to deliver a final product to solve an issue related to validating methods of payment (e.g. Revolut, Cash) for a Christmas Ball.
                    <br/>
                    During this event, we worked together to prototype an idea for a planner website containing a checklist, an online payment processing using Stripe, and a dynamic QR-code scanning system for tickets.
                    <br/>
                    I was in charge of designing the QR code scanning functionality of the app. My mission was to make it so that scanning the QR code would allow you to be checked in as "present" on the date of the Christmas Ball (to be allowed entry)
                    <br/>
                    Although our product did not win us any prizes, I am still glad we managed to work together to produce a result that we could be proud of. I've learnt more on how to communicate and pass on my ideas to others in a group from this experience.
                    <img alt="The whiteboard we had for planning out our app"/>
                    <img alt="Our group's Christmas Ball solution is being presented!"/>
                </p><br/>
                
                <p> <b>Hardware Inspector Project:</b><br/> 
                    This was our capstone project for the Computer Architecture class taught by Mr. Mark Burkley in our ISE class. I was the group leader of a team of 4 people, and our task was to create a hardware inspector which would export a Linux/Windows device's hardware data into a clean, readable HTML file.
                    <br/>
                    The hardware data we decided to include were information related to the PCI/USB devices, the GPU, CPU and RAM of the device which ran the Java code. 
                    <br/>
                    I was the group leader of the project, while also being in charge of designing the directory tree and the Windows compatibility aspect of the program. From actually being in charge of a group, I've learnt that a terrible group leader is one who coerces their team on every single step, and also one who relies on concrete times and dates.
                    <br/>
                    <img alt="The whiteboard for the Directory Tree structure I planned out with my groupmates"/>
                </p>
                    
            </li>
        </ul>

        <br/><hr/><br/>
        <h2>Projects</h2>
        <p>Here's some more information on the projects that I've worked on.</p>
        <ul>
            <li>
                <p><b>Project: </b>Hardware Inspector (Computer Architecture class)</p>
                <p><b>Description:</b> Website inspector produced in a group of 4 people. Project is Linux and Windows compatible, exports your hardware data (PCI/USB devices, GPU, CPU, RAM, etc.) into a clean, readable HTML file.</p>
                <p><b>Role:</b> Group leader, designer of directory tree structure, developer of Windows compatibility. </p>
                <p><b>Lesson:</b> Overly rigorous planning kills the team's productivity.</p>
                <p><b>Source:</b> <a href="https://github.com/dangvu-forwork/markitechture-project"></a></p>
                <img alt=""/>
            </li><br/>

            <li>
                <p><b>Project: </b>Current Portfolio Website</p>
                <p><b>Description: </b>This is the GitHub page for the portfolio that you are reading right now. It contains the UI/UX design of this website. The development branch is for previewing features not pushed to production.</p>
                <p><b>Role: </b>Designer of UI/UX, biography author.</p>
                <p><b>Lesson: </b>Projects should not be an one-off thing for grades.</p>
                <p><b>Source: </b><a href="https://github.com/dangvu-forwork/My-Portfolio-Website"></a></p>
                <img alt="Wait, this is inception?"/>
            </li><br/>

            <li>
                <p><b>Project: </b>Art Blog (DevOps class)</p>
                <p><b>Description:</b> This is the final product of my DevOps class. It is a blog made with the Astro framework, utilizing a flexible frontend framework that uses .mdx and Infrastructure as Code deployed on AWS.</p>
                <p><b>Role: </b>Implementation of AWS Infrastructure as Code, GitHub CI/CD, Astro UI/UX/Logic.</p>
                <p><b>Lesson:</b> Be responsible yet blameless on mistakes made along the way and persevere to fix these mistakes.</p>
                <p><b>Source:</b> <a href="https://github.com/dangvu-forwork/my-astro-blog"></a></p>
                <img alt="One of the blog posts on my blog"/>
            </li><br/>
        </ul>

        <br/><hr/><br/>

        <h2>Work and Achievements</h2>
        <ul>
            <li>
                <p><b>Volunteer Work: </b>Crisis Director - UNSC Committee - TOSMUN (The Olympia Schools' Model United Nations)</p>
                <p><b>Responsibilities: </b>Detailing the stances of delegates on the Persian Gulf War, reviewing personal/joint directives of country delegates (as in, the actions they will take that will affect the committee), reviewing the final Draft Resolution to resolve the problem of the Persian Gulf War.</p>
                <p><b>Effects: </b>Committee passed their final Draft Resolution, every delegate is happy with the result of the Draft Resolution, order of the committee is maintained.</p>
            </li><br/>

            <li>
                <p><b>Achievement: </b>Fifth Place, High School CaseCode Competition of Vietnam</p>
                <p><b>Responsibilities: </b>UI/UX design, idea planning, GitHub Project Management</p>
                <p><b>Lesson:</b> Maintaining initiative is the most important process of a project.</p>
            </li><br/>
        </ul>
        
        <h2>For what I've learned during lectures, visit <a href="/development.html">this link.</a></h2>
    </main>
)}