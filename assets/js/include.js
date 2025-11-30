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
        })
        .catch(error => {
            console.error("Error:", error);
        });
}
