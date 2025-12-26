using UnityEngine;
using UnityEngine.UI;

public class HealthBar : MonoBehaviour
{
    public Slider healthSlider;
    public Slider easeHealthSlider;
    private float lerpSpeed = 1f; // Adjusted for clarity, represents speed of easing

    public HealthComponent targetHealthComponent; // Assign this in the inspector

    // Removed targetHealthFraction since we will now directly use healthSlider.value

    private void Start()
    {
        if (targetHealthComponent != null)
        {
            targetHealthComponent.onHealthChanged.AddListener(UpdateHealthBar);

            // Initialize both sliders to the current health fraction at the start
            float initialHealthFraction = targetHealthComponent.GetCurrentHealthFraction();
            healthSlider.value = initialHealthFraction;
            easeHealthSlider.value = initialHealthFraction; // Ensure easing slider matches the health slider initially
        }
    }

    private void UpdateHealthBar(float healthFraction)
    {
        healthSlider.value = healthFraction; // Immediately update the main health bar
        // Removed the line that updates targetHealthFraction
    }

    private void Update()
    {
        // Continuously lerp the easeHealthSlider's value towards the healthSlider's value
        easeHealthSlider.value = Mathf.Lerp(easeHealthSlider.value, healthSlider.value, lerpSpeed * Time.deltaTime);
    }

    private void OnDestroy()
    {
        if (targetHealthComponent != null)
        {
            targetHealthComponent.onHealthChanged.RemoveListener(UpdateHealthBar);
        }
    }
}
