import path from 'path';
import multer from 'multer';

const storage = multer.diskStorage({
    destination: function(req, file, cd) {
        cd(null, path.resolve('public/temp'));  // Use absolute path to ensure correct resolution
    },
    filename: function(req, file, cd) {
        cd(null, file.originalname);  // Keep the original filename
    }
});

export const upload = multer({ storage: storage });
