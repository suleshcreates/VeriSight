"""
Region pinpointing logic for deepfake analysis.
Maps heatmap activations to semantic facial zones.
"""

import numpy as np

def analyze_regions(heatmap: np.ndarray) -> dict:
    """
    Analyze heatmap to find the facial region with highest activation.
    
    Args:
        heatmap: 2D numpy array (normalized 0-1).
        
    Returns:
        {
            "primary_region": str (e.g. "Mouth", "Eyes"),
            "region_confidence": float (0-1),
            "zone_activations": dict
        }
    """
    h, w = heatmap.shape
    
    # Define zones (standardized for 299x299 face crop)
    # y_start, y_end, x_start, x_end
    zones = {
        "Forehead": (0, int(0.25 * h), 0, w),
        "Eyes": (int(0.25 * h), int(0.45 * h), 0, w),
        "Nose": (int(0.45 * h), int(0.65 * h), int(0.25 * w), int(0.75 * w)),
        "Cheeks": (int(0.45 * h), int(0.65 * h), 0, w), # Overlaps nose but wider
        "Mouth": (int(0.65 * h), int(0.85 * h), int(0.2 * w), int(0.8 * w)),
        "Jaw": (int(0.85 * h), h, 0, w),
    }
    
    max_score = -1.0
    primary_region = "Unknown"
    zone_scores = {}
    
    for name, (y1, y2, x1, x2) in zones.items():
        # Handle Cheeks special case (exclude nose center)
        if name == "Cheeks":
            # Left cheek
            l_score = np.mean(heatmap[y1:y2, 0:int(0.25*w)])
            # Right cheek
            r_score = np.mean(heatmap[y1:y2, int(0.75*w):w])
            score = max(l_score, r_score)
        else:
            region_map = heatmap[y1:y2, x1:x2]
            score = np.mean(region_map) if region_map.size > 0 else 0.0
            
        zone_scores[name] = float(score)
        
        if score > max_score:
            max_score = score
            primary_region = name
            
    return {
        "primary_region": primary_region,
        "region_confidence": round(float(max_score), 4),
        "zone_activations": zone_scores
    }
