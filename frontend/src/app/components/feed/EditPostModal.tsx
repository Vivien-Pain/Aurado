import type {ChangeEvent, RefObject} from 'react';
import {motion} from 'motion/react';
import {Loader2, X, Image as ImageIcon} from 'lucide-react';
import {Button} from '../ui/button';
import { getMediaUrl } from '../../../lib/formatters';

interface EditPostModalProps {
    editContent: string,
    setEditContent: (content: string) => void,
    editExistingMedia: string[],
    editNewPreviews: string[],
    editNewFiles: File[],
    handleRemoveExistingMedia: (url: string) => void,
    handleRemoveNewMedia: (index: number) => void,
    handleEditFileChange: (e: ChangeEvent<HTMLInputElement>) => void,
    handleEditSubmit: () => void,
    isSubmittingEdit: boolean,
    onClose: () => void,
    baseUrl?: string,
    editFileInputRef: RefObject<HTMLInputElement | null>,
    nonEditableContent?: string
}

export function EditPostModal({
                                  editContent,
                                  setEditContent,
                                  editExistingMedia,
                                  editNewPreviews,
                                  editNewFiles,
                                  handleRemoveExistingMedia,
                                  handleRemoveNewMedia,
                                  handleEditFileChange,
                                  handleEditSubmit,
                                  isSubmittingEdit,
                                  onClose,
                                  editFileInputRef
                              }: EditPostModalProps) {
    return (
        <div
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4"
            onClick={onClose}>
            <motion.div initial={{opacity: 0, y: "100%"}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: "100%"}}
                        transition={{type: "spring", stiffness: 300, damping: 25}} onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
                <header className="flex justify-between items-center mb-4">
                    <Button variant="ghost" onClick={onClose}>Annuler</Button>
                    <h3 className="font-bold text-lg">Modifier le post</h3>
                    <div className="w-16"></div>
                </header>

                <div className="flex-1 overflow-y-auto">
                    <textarea
                        className="w-full p-4 border rounded-2xl min-h-[120px] outline-none focus:ring-1 focus:ring-brand bg-gray-50"
                        value={editContent} onChange={(e) => setEditContent(e.target.value)}
                        placeholder="Quoi de neuf ?"
                    />

                    {(editExistingMedia.length > 0 || editNewPreviews.length > 0) && (
                        <div
                            className={`mt-4 grid gap-2 ${editExistingMedia.length + editNewPreviews.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                            {editExistingMedia.map((url, index) => {
                                const fullUrl = getMediaUrl(url);
                                return (
                                    <div key={`ext-${index}`}
                                         className="relative rounded-2xl overflow-hidden bg-gray-100 flex justify-center items-center border">
                                        <Button variant="gray" size="icon" onClick={() => handleRemoveExistingMedia(url)}
                                                className="absolute top-2 right-2 rounded-full h-8 w-8 z-10">
                                            <X size={16}/>
                                        </Button>
                                        {fullUrl.match(/\.(mp4|webm|ogg)$/i) ? (
                                            <video src={fullUrl} className="max-h-40 w-full object-cover"/>
                                        ) : (
                                            <img src={fullUrl} alt="Existant" className="max-h-40 w-full object-cover"/>
                                        )}
                                    </div>
                                );
                            })}
                            {editNewPreviews.map((url, index) => (
                                <div key={`new-${index}`}
                                     className="relative rounded-2xl overflow-hidden bg-gray-100 flex justify-center items-center border">
                                    <Button variant="gray" size="icon" onClick={() => handleRemoveNewMedia(index)}
                                            className="absolute top-2 right-2 rounded-full h-8 w-8 z-10">
                                        <X size={16}/>
                                    </Button>
                                    {editNewFiles[index]?.type.startsWith('video/') ? (
                                        <video src={url} className="max-h-40 w-full object-cover"/>
                                    ) : (
                                        <img src={url} alt="Nouveau" className="max-h-40 w-full object-cover"/>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <footer className="flex justify-between items-center mt-6 pt-4 border-t">
                    <input type="file" multiple accept="image/*,video/*" className="hidden" ref={editFileInputRef}
                           onChange={handleEditFileChange}/>
                    <Button variant="ghost" size="icon" onClick={() => editFileInputRef.current?.click()}
                            className="text-brand rounded-full">
                        <ImageIcon size={22}/>
                    </Button>
                    <Button onClick={handleEditSubmit}
                            disabled={isSubmittingEdit || (!editContent.trim() && editExistingMedia.length === 0 && editNewFiles.length === 0)}
                            className="px-8 rounded-xl font-bold">
                        {isSubmittingEdit ? <Loader2 className="animate-spin"/> : "Enregistrer"}
                    </Button>
                </footer>
            </motion.div>
        </div>
    );
}