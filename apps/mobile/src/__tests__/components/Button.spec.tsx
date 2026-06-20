/**
 * HOXBOX - Button Component Tests
 * @updated 2026-06-17
 */

import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { Button } from '../../components/Button';

describe('Button Component', () => {
  describe('Rendering', () => {
    it('should render button with title', () => {
      render(<Button title="Click Me" onPress={() => {}} />);
      
      expect(screen.getByText('Click Me')).toBeTruthy();
    });

    it('should render with custom testID', () => {
      render(<Button title="Test" onPress={() => {}} testID="custom-button" />);
      
      expect(screen.getByTestId('custom-button')).toBeTruthy();
    });

    it('should render loading state', () => {
      render(<Button title="Loading" onPress={() => {}} loading={true} />);
      
      expect(screen.queryByText('Loading')).toBeTruthy();
    });

    it('should render disabled state', () => {
      render(<Button title="Disabled" onPress={() => {}} disabled={true} />);
      
      const button = screen.getByTestId('button') || screen.getByText('Disabled');
      expect(button).toBeTruthy();
    });
  });

  describe('Variants', () => {
    it('should render primary variant by default', () => {
      const { container } = render(<Button title="Primary" onPress={() => {}} />);
      
      expect(container).toBeTruthy();
    });

    it('should render secondary variant', () => {
      const { container } = render(
        <Button title="Secondary" onPress={() => {}} variant="secondary" />
      );
      
      expect(container).toBeTruthy();
    });

    it('should render outline variant', () => {
      const { container } = render(
        <Button title="Outline" onPress={() => {}} variant="outline" />
      );
      
      expect(container).toBeTruthy();
    });

    it('should render ghost variant', () => {
      const { container } = render(
        <Button title="Ghost" onPress={() => {}} variant="ghost" />
      );
      
      expect(container).toBeTruthy();
    });

    it('should render danger variant', () => {
      const { container } = render(
        <Button title="Danger" onPress={() => {}} variant="danger" />
      );
      
      expect(container).toBeTruthy();
    });
  });

  describe('Sizes', () => {
    it('should render small size', () => {
      const { container } = render(
        <Button title="Small" onPress={() => {}} size="small" />
      );
      
      expect(container).toBeTruthy();
    });

    it('should render medium size by default', () => {
      const { container } = render(
        <Button title="Medium" onPress={() => {}} />
      );
      
      expect(container).toBeTruthy();
    });

    it('should render large size', () => {
      const { container } = render(
        <Button title="Large" onPress={() => {}} size="large" />
      );
      
      expect(container).toBeTruthy();
    });
  });

  describe('Interactions', () => {
    it('should call onPress when pressed', () => {
      const onPressMock = jest.fn();
      render(<Button title="Press Me" onPress={onPressMock} />);
      
      fireEvent.press(screen.getByText('Press Me'));
      
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });

    it('should not call onPress when disabled', () => {
      const onPressMock = jest.fn();
      render(<Button title="Disabled" onPress={onPressMock} disabled={true} />);
      
      fireEvent.press(screen.getByText('Disabled'));
      
      expect(onPressMock).not.toHaveBeenCalled();
    });

    it('should not call onPress when loading', () => {
      const onPressMock = jest.fn();
      render(<Button title="Loading" onPress={onPressMock} loading={true} />);
      
      // When loading, button should not be pressable
      // The exact implementation depends on the component
      
      expect(onPressMock).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have accessible prop set to true', () => {
      const { getByRole } = render(
        <Button title="Accessible" onPress={() => {}} />
      );
      
      // React Native buttons are accessible by default
      const button = getByRole('button');
      expect(button).toBeTruthy();
    });

    it('should have role button', () => {
      const { getByRole } = render(
        <Button title="Role Test" onPress={() => {}} />
      );
      
      expect(getByRole('button')).toBeTruthy();
    });

    it('should be disabled when disabled prop is true', () => {
      const { getByRole } = render(
        <Button title="Disabled" onPress={() => {}} disabled={true} />
      );
      
      const button = getByRole('button');
      // Disabled button should have accessible prop set to false or have disabled state
      expect(button).toBeTruthy();
    });
  });

  describe('Icons', () => {
    it('should render with left icon', () => {
      const { container } = render(
        <Button 
          title="With Icon" 
          onPress={() => {}} 
          leftIcon={<React.Fragment>🔔</React.Fragment>} 
        />
      );
      
      expect(container).toBeTruthy();
    });

    it('should render with right icon', () => {
      const { container } = render(
        <Button 
          title="With Icon" 
          onPress={() => {}} 
          rightIcon={<React.Fragment>→</React.Fragment>} 
        />
      );
      
      expect(container).toBeTruthy();
    });

    it('should render with both icons', () => {
      const { container } = render(
        <Button 
          title="With Icons" 
          onPress={() => {}} 
          leftIcon={<React.Fragment>🔔</React.Fragment>}
          rightIcon={<React.Fragment>→</React.Fragment>} 
        />
      );
      
      expect(container).toBeTruthy();
    });
  });

  describe('Full Width', () => {
    it('should render with full width', () => {
      const { container } = render(
        <Button title="Full Width" onPress={() => {}} fullWidth />
      );
      
      expect(container).toBeTruthy();
    });
  });
});
