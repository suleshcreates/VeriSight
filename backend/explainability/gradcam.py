"""
Grad-CAM Implementation for Xception Deepfake Detection.

Generates visual explanations for model decisions by highlighting
important regions in the input image.
"""

import cv2
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

class GradCAM:
    """
    Grad-CAM: Gradient-weighted Class Activation Mapping.
    Hooks into a target convolutional layer to capture gradients and activations.
    """

    def __init__(self, model, target_layer):
        self.model = model
        self.target_layer = target_layer
        self.gradients = None
        self.activations = None

        # Register hooks
        self._register_hooks()

    def _register_hooks(self):
        def forward_hook(module, input, output):
            self.activations = output

        def backward_hook(module, grad_in, grad_out):
            self.gradients = grad_out[0]

        self.target_layer.register_forward_hook(forward_hook)
        self.target_layer.register_backward_hook(backward_hook)

    def generate(self, input_tensor, target_class_index=1):
        """
        Generate Grad-CAM heatmap for a specific class.
        
        Args:
            input_tensor: Preprocessed image tensor (1, 3, 299, 299).
            target_class_index: Class to explain (default 1 = Fake).
        
        Returns:
            heatmap: Numpy array (299, 299) float 0-1.
        """
        # zero grads
        self.model.zero_grad()
        
        # Forward pass
        output = self.model(input_tensor)
        
        # Target score
        target = output[0][target_class_index]
        
        # Backward pass
        target.backward()
        
        # Get captured gradients and activations
        gradients = self.gradients
        activations = self.activations
        
        # Global Average Pooling of gradients
        pooled_gradients = torch.mean(gradients, dim=[0, 2, 3])
        
        # Weight activations by gradients
        for i in range(activations.shape[1]):
            activations[:, i, :, :] *= pooled_gradients[i]
            
        # Average the channels of the activations
        heatmap = torch.mean(activations, dim=1).squeeze()
        
        # ReLU
        heatmap = F.relu(heatmap)
        
        # Normalize
        heatmap /= torch.max(heatmap)
        
        return heatmap.detach().cpu().numpy()

def apply_heatmap(heatmap, original_image, alpha=0.4):
    """
    Overlay heatmap on original image.
    
    Args:
        heatmap: 2D numpy array (0-1).
        original_image: PIL Image (RGB).
        alpha: Opacity of heatmap.
        
    Returns:
        PIL Image with heatmap overlay.
    """
    original_np = np.array(original_image)
    h, w = original_np.shape[:2]
    
    # Resize heatmap to match image
    heatmap_resized = cv2.resize(heatmap, (w, h))
    
    # Colorize
    heatmap_uint8 = np.uint8(255 * heatmap_resized)
    heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
    
    # Convert heatmap to RGB (OpenCV uses BGR)
    heatmap_color = cv2.cvtColor(heatmap_color, cv2.COLOR_BGR2RGB)
    
    # Blend
    overlay = cv2.addWeighted(original_np, 1 - alpha, heatmap_color, alpha, 0)
    
    return Image.fromarray(overlay)
