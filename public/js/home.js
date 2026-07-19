// function checkOrientation() {
//     if (window.innerHeight < window.innerWidth) {
//       alert("Per una migliore esperienza, ruota il dispositivo in verticale!");
//       document.body.style.display = "none"; // Nascondi la pagina in orizzontale
//     } else {
//       document.body.style.display = "block"; // Mostra la pagina in verticale
//     }
//   }
//  }
// // Esegui il controllo a ogni resize



const boxes = document.querySelectorAll(".box");
const video = document.querySelector(".box1-video");


if (video) {
   
    video.play().catch(err => {
        console.log('Initial autoplay blocked, will retry:', err);
    });

    
    setTimeout(() => {
        video.play().catch(err => {
            console.log('Delayed autoplay blocked:', err);
        });
    }, 100);

    
    const playOnInteraction = () => {
        video.play();
        document.removeEventListener('click', playOnInteraction);
        document.removeEventListener('scroll', playOnInteraction);
    };
    document.addEventListener('click', playOnInteraction, { once: true });
    document.addEventListener('scroll', playOnInteraction, { once: true });
}

const cardContainer = document.querySelector(".box3");
const frontText = document.querySelectorAll(".front-text");
const icons = document.querySelectorAll(".icon-container");
var windowsWidth = window.innerWidth;
var windowsHeight = window.innerHeight;

window.addEventListener("resize", () => {
    windowsWidth = window.innerWidth;
    windowsHeight = window.innerHeight;
    if (windowsWidth < 500) {
        boxes.forEach(box => {
            box.classList.add("show");
        });
    }
});

if (windowsWidth < 500) {
    boxes.forEach(box => {
        box.classList.add("show");
        video.play();
    });
}


window.addEventListener("scroll", () => {

    if (windowsWidth > 500) {
        boxes.forEach(box => {
            const boxBottom = box.getBoundingClientRect().bottom;

            if (boxBottom - 50 < windowsHeight) {
                if (!box.classList.contains("show") && box.classList.contains("box1")) {
                    video.currentTime = 0; // Set the video time to the beginning
                    video.play(); // Start playing the video from the beginning
                }
                box.classList.add("show");

            } else {
                box.classList.remove("show");
            }
        });
    }

    const cardContainerBottom = cardContainer.getBoundingClientRect().bottom;
    frontText.forEach(text => {
        if (cardContainerBottom - 50 < windowsHeight) {
            text.classList.add("front-text-show");
            icons.forEach(icon => {
                icon.classList.add("icon-container-show");
            });
        } else if (cardContainer.getBoundingClientRect().top > windowsHeight) {
            text.classList.remove("front-text-show");
            icons.forEach(icon => {
                icon.classList.remove("icon-container-show");
            });
        }
    });

});