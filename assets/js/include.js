function includeHTML(id, file) {
    fetch(file)
        .then(response => {
            if (!response.ok) {
                throw new Error("File tidak ditemukan: " + file);
            }
            return response.text();
        })
        .then(data => {
            document.getElementById(id).innerHTML = data;
            
            // Jalankan script yang ada di dalam konten yang di-load
            const scripts = document.getElementById(id).querySelectorAll('script');
            scripts.forEach(script => {
                const newScript = document.createElement('script');
                if (script.src) {
                    newScript.src = script.src;
                } else {
                    newScript.textContent = script.textContent;
                }
                document.body.appendChild(newScript);
            });
            
            // Tambahan: Trigger event setelah konten di-load
            // Tunggu sebentar untuk memastikan DOM sudah siap
            setTimeout(() => {
                const event = new CustomEvent('contentLoaded', { detail: { id: id } });
                document.dispatchEvent(event);
            }, 50);
        })
        .catch(error => {
            console.error("Error:", error);
        });
}